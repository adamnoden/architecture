"""Check independently supplied live PR coordinates and original provider ZIPs."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
import json
import os
from pathlib import Path
import re

from run import ROLES, check, cold, need, provider
from verify import ROOT, SOURCE, START, END, PRE, POST, SOURCE_STEPS, check_live_pr
from strict_zip import ExpectedMember, verify_zip_bytes

COMPARE = 'Native comparison only'


def ledger(rows):
    jobs = {j['name']:j for j in rows}
    need(len(rows)==len({j['id'] for j in rows})==7 and
         set(jobs)=={SOURCE,COMPARE,*('Native '+role for role in ROLES)},'wrong jobs')
    reads = [s['name'] for s in jobs[COMPARE]['steps'] if s['name'].startswith('Read ')]
    need(len(reads)==5,'missing commitments')
    uploads = {}
    for role,name in zip(ROLES,reads):
        match = re.fullmatch('Read '+role+r' ([1-9]\d*) (?:sha256:)?([a-f0-9]{64}) ([a-f0-9]{64})-([1-9]\d*)',name)
        need(match,'wrong commitment')
        uploads[role] = match.groups()
    need(len({v[0] for v in uploads.values()})==5,'duplicate artifact')
    return jobs,uploads,START+('Require all roles','Checkout','Setup Node',*reads,'Compare native roles')+END


def verify(a):
    def source():
        return cold.source(a.base,a.head,a.merge,a.branch,a.pr,a.run,a.attempt)
    identity = source()
    token = os.environ['GITHUB_TOKEN']
    def read():
        return provider._GithubReadAPI(token)
    path = ROOT+f'/actions/runs/{a.run}/attempts/{a.attempt}/jobs'
    def observe():
        client = read()
        check_live_pr(client,ROOT,a)
        return ledger(provider.pages(client,path,'jobs'))
    jobs,uploads,steps = observe()

    def authenticate(role):
        aid,digest,member,length = uploads[role]
        job = jobs['Native '+role]
        policy = provider.OriginPolicy('adamnoden/architecture',1400806405,a.workflow,cold.WORKFLOW,
            cold.WORKFLOW,'pull_request',a.run,a.attempt,a.head,a.branch,a.pr,a.base,job['id'],
            job['name'],role,START+PRE+('Measure','Upload')+POST,'Measure','Upload')
        raw = (a.archives/(role+'.zip')).read_bytes()
        identity = provider.UploadIdentity(int(aid),digest,len(raw))
        origin = provider.read_origin_metadata(token,policy,identity)
        need(all(origin[k]==v for k,v in provider.job_projection(job,policy,origin).items()),'attempt drift')

        def boundaries():
            client = read()
            result = {}
            for name,sequence in ((SOURCE,SOURCE_STEPS),(COMPARE,steps)):
                other = jobs[name]
                p = replace(policy,job_name=name,job_id=other['id'],step_names=sequence)
                projection = provider.job_projection(other,p,origin)
                numeric = client.get(ROOT+'/actions/jobs/'+str(p.job_id))
                need(projection==provider.job_projection(numeric,p,origin),'numeric drift')
                result[name]=projection
            need(provider.time(result[SOURCE]['jobCompletedAt'])<=provider.time(origin['jobStartedAt'])
                 <=provider.time(origin['jobCompletedAt'])<=provider.time(result[COMPARE]['jobStartedAt']),
                 'order drift')
            return result

        records = boundaries()
        members = verify_zip_bytes(raw,len(raw),digest,{'cold.json':ExpectedMember(int(length),member)})
        report = provider.strict_json(members['cold.json'])
        need(boundaries()==records,'changed chronology')
        return origin,records,report

    # Each block uses the original provider reader's timeout. No cached response.
    with ThreadPoolExecutor(max_workers=3) as pool:
        results = dict(zip(ROLES,pool.map(authenticate,ROLES)))
    origins = {k:v[0] for k,v in results.items()}
    records = results['oracle'][1]
    need(all(r[1]==records for r in results.values()),'inconsistent boundary jobs')
    for first,second in [('rh-1','rh-3'),('rh-2','rh-4')]:
        need(provider.time(origins[first]['jobCompletedAt'])<=provider.time(origins[second]['jobStartedAt']),
             'overlapping waves')
    result = check({k:v[2] for k,v in results.items()},identity)
    need(observe()==(jobs,uploads,steps) and source()==identity,'final source or attempt drift')
    return dict(source=identity,uploads=uploads,origins=origins,records=records,result=result)


if __name__=='__main__':
    parser = argparse.ArgumentParser()
    for key in ('pr','run','attempt','workflow','base','head','merge','branch','archives'):
        kind = int if key in ('pr','run','attempt','workflow') else Path if key=='archives' else str
        parser.add_argument('--'+key,type=kind,required=True)
    print(json.dumps(verify(parser.parse_args()),indent=2))

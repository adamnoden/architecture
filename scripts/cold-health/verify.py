"""Independent readback against an open PR's reviewed synthetic merge checkout."""
import argparse
from dataclasses import replace
import json
import os
from pathlib import Path
import re

import cold
from cold import provider as api, need
from attest import check_live_pr
from strict_zip import ExpectedMember, verify_zip_bytes

ROOT = '/repos/adamnoden/architecture'
SOURCE = 'Cold source'
COMPARE = 'Cold comparison only'
START = ('Set up job',)
END = ('Post Setup Node', 'Post Checkout', 'Complete job')
PRE = ('Checkout', 'Setup structural numerical runtime', 'Install pinned structural numerical dependencies',
       'Setup Node', 'Install locked dependencies', 'Prepare the pinned finite runtime for this isolated worker',
       'Prepare browser system dependencies for homepage review', 'Validate packet and lease declaration',
       'Cache verified publication fonts', 'Render project-control projections for validation',
       'Build and review homepage in browser')
PREVIEW = ('Retain built website for rendered review', 'Retain homepage browser evidence')
POST = ('Post Cache verified publication fonts', 'Post Setup Node',
        'Post Setup structural numerical runtime', 'Post Checkout', 'Complete job')
SOURCE_STEPS = START + ('Checkout', 'Setup Node', 'Install locked dependencies',
    'Check preflight controls', 'Require every current saved engineering document to admit',
    'Observe live packet and lease before expensive validation', 'Check cold controls') + END


def ledger(jobs):
    by_name = {j['name']:j for j in jobs}
    need(len(jobs) == len({j['id'] for j in jobs}) == 5 and
         set(by_name) == {SOURCE, COMPARE, *('Cold '+role for role in cold.ROLES)}, 'wrong attempt jobs')
    reads = [s['name'] for s in by_name[COMPARE]['steps'] if s['name'].startswith('Read ')]
    need(len(reads) == 3, 'missing upload commitments')
    uploads = {}
    for role, name in zip(cold.ROLES, reads):
        match = re.fullmatch('Read '+role+r' ([1-9]\d*) (?:sha256:)?([a-f0-9]{64}) ([a-f0-9]{64})-([1-9]\d*)',name)
        need(match, 'unbound artifact')
        uploads[role] = match.groups()
    need(len({a[0] for a in uploads.values()}) == 3, 'duplicate artifact')
    steps = START + ('Require all roles', 'Checkout', 'Setup Node', *reads, 'Compare cold roles') + END
    return by_name, uploads, steps


def chronology(client, jobs, policy, origin, steps):
    records = {}
    for name, names in ((SOURCE,SOURCE_STEPS), (COMPARE,steps)):
        job = jobs[name]
        p = replace(policy,job_id=job['id'],job_name=name,step_names=names)
        expected = api.job_projection(job,p,origin)
        numeric = client.get(ROOT+'/actions/jobs/'+str(p.job_id))
        need(expected == api.job_projection(numeric,p,origin), 'job changed')
        records[name] = expected
    need(api.time(records[SOURCE]['jobCompletedAt']) <= api.time(origin['jobStartedAt'])
         <= api.time(origin['jobCompletedAt']) <= api.time(records[COMPARE]['jobStartedAt']),
         'job order mismatch')
    return records


def verify(a):
    def source():
        return cold.source(a.base,a.head,a.merge,a.branch,a.pr,a.run,a.attempt)
    identity = source()
    token = os.environ['GITHUB_TOKEN']
    client = api._GithubReadAPI(token)
    check_live_pr(client,ROOT,a)
    path = ROOT+f'/actions/runs/{a.run}/attempts/{a.attempt}/jobs'
    def observe():
        return ledger(api.pages(client,path,'jobs'))
    jobs, uploads, steps = observe()
    reports, origins = {}, {}
    for role in cold.ROLES:
        aid, digest, member, length = uploads[role]
        job = jobs['Cold '+role]
        worker_steps = START + PRE + (() if role == 'health-rh' else PREVIEW) + ('Measure','Upload') + POST
        policy = api.OriginPolicy('adamnoden/architecture',1400806405,a.workflow,cold.WORKFLOW,cold.WORKFLOW,
            'pull_request',a.run,a.attempt,a.head,a.branch,a.pr,a.base,job['id'],job['name'],role,
            worker_steps,'Measure','Upload')
        raw = (a.archives/(role+'.zip')).read_bytes()
        upload = api.UploadIdentity(int(aid),digest,len(raw))
        origin = api.read_origin_metadata(token,policy,upload)
        origins[role] = origin
        records = chronology(client,jobs,policy,origin,steps)
        members = verify_zip_bytes(raw,len(raw),digest,{'cold.json':ExpectedMember(int(length),member)})
        reports[role] = api.strict_json(members['cold.json'])
        need(chronology(client,jobs,policy,origin,steps) == records, 'changed chronology')
    result = cold.check_reports(reports,identity,cold.plan())
    need(observe() == (jobs,uploads,steps) and source() == identity, 'job or source drift')
    check_live_pr(client,ROOT,a)
    return dict(source=identity,uploads=uploads,origins=origins,records=records,result=result)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    for key in ('pr','run','attempt','workflow','base','head','merge','branch','archives'):
        kind = int if key in ('pr','run','attempt','workflow') else Path if key == 'archives' else str
        parser.add_argument('--'+key,type=kind,required=True)
    print(json.dumps(verify(parser.parse_args()),indent=2))

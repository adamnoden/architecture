"""Authenticate the integrated diagnostic against live PR coordinates and six original ZIPs."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from dataclasses import replace
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re

import paired_health as runner
from verify import ROOT, SOURCE, START, END, PRE, POST, SOURCE_STEPS, check_live_pr
from strict_zip import ExpectedMember, Limits, verify_zip_bytes

cold = runner.cold
need, provider = cold.need, cold.provider
ROLES = ('oracle', 'core', 'rh-1', 'rh-2', 'rh-3', 'rh-4')
WAVES = (('core', 'oracle'), ('rh-1', 'rh-3'), ('rh-2', 'rh-4'))
COMPARE = 'Native comparison only'
WORKER_STEPS = START + PRE + ('Measure', 'Upload') + POST


def ledger(rows):
    jobs = {j['name']: j for j in rows}
    need(len(rows) == len({j['id'] for j in rows}) == len(ROLES) + 2
         and all(provider.posid(j['id']) for j in rows)
         and set(jobs) == {SOURCE, COMPARE, *('Native ' + role for role in ROLES)}, 'wrong jobs')
    reads = [s['name'] for s in jobs[COMPARE]['steps'] if s['name'].startswith('Read ')]
    need(len(reads) == len(ROLES), 'missing commitments')
    uploads = {}
    for role, name in zip(ROLES, reads):
        match = re.fullmatch('Read ' + role +
            r' ([1-9][0-9]{0,18}) (?:sha256:)?([a-f0-9]{64}) ([a-f0-9]{64})-([1-9][0-9]{0,7})', name)
        need(match and provider.posid(int(match[1])) and int(match[4]) <= Limits().member,
             'wrong commitment')
        uploads[role] = match.groups()
    need(len({v[0] for v in uploads.values()}) == len(ROLES), 'duplicate artifact')
    steps = START + ('Require all roles', 'Checkout', 'Setup Node', *reads, 'Compare native roles') + END
    need(tuple(s['name'] for s in jobs[COMPARE]['steps']) == steps, 'unexpected comparator steps')
    return jobs, uploads, steps


def boundaries(client, jobs, policy, origin, steps):
    records = {}
    for name, sequence in ((SOURCE, SOURCE_STEPS), (COMPARE, steps)):
        other = jobs[name]
        p = replace(policy, job_name=name, job_id=other['id'], step_names=sequence)
        projection = provider.job_projection(other, p, origin)
        numeric = client.get(ROOT + '/actions/jobs/' + str(p.job_id))
        need(projection == provider.job_projection(numeric, p, origin), 'numeric drift')
        records[name] = projection
    need(provider.time(records[SOURCE]['jobCompletedAt']) <= provider.time(origin['jobStartedAt'])
         <= provider.time(origin['jobCompletedAt']) <= provider.time(records[COMPARE]['jobStartedAt']),
         'order drift')
    return records


def waves(origins):
    need(set(origins) == set(ROLES), 'wrong role inventory')
    for first, second in WAVES:
        need(provider.time(origins[first]['jobCompletedAt']) <= provider.time(origins[second]['jobStartedAt']),
             'overlapping waves: ' + first + ' -> ' + second)


def verify(a):
    need(tuple(runner.ROLES) == ROLES and cold.WORKFLOW == '.github/workflows/shadow-integrated-health.yml',
         'unreviewed roles or workflow')

    def source():
        return cold.source(a.base, a.head, a.merge, a.branch, a.pr, a.run, a.attempt)

    identity = source()
    token = os.environ['GITHUB_TOKEN']

    def read():
        return provider._GithubReadAPI(token)

    path = ROOT + f'/actions/runs/{a.run}/attempts/{a.attempt}'

    def observe():
        client = read()
        check_live_pr(client, ROOT, a)
        return ledger(provider.pages(client, path + '/jobs', 'jobs'))

    jobs, uploads, steps = observe()
    policies = {}
    for role in ROLES:
        job = jobs['Native ' + role]
        policies[role] = provider.OriginPolicy('adamnoden/architecture', 1400806405, a.workflow,
            cold.WORKFLOW, cold.WORKFLOW, 'pull_request', a.run, a.attempt, a.head, a.branch, a.pr, a.base,
            job['id'], job['name'], role, WORKER_STEPS, 'Measure', 'Upload')
    common = provider.run_projection(read().get(path), policies['oracle'])

    def authenticate(role):
        aid, digest, member, length = uploads[role]
        policy = policies[role]
        with (a.archives / (role + '.zip')).open('rb') as f:
            raw = f.read(Limits().archive + 1)
        upload = provider.UploadIdentity(int(aid), digest, len(raw))
        origin = provider.read_origin_metadata(token, policy, upload)
        need(all(origin[k] == v for k, v in common.items()), 'run drift')
        job = provider.job_projection(jobs[policy.job_name], policy, common)
        need(all(origin[k] == v for k, v in job.items()), 'attempt drift')
        records = boundaries(read(), jobs, policy, origin, steps)
        members = verify_zip_bytes(raw, len(raw), digest, {'cold.json': ExpectedMember(int(length), member)})
        report = provider.strict_json(members['cold.json'])
        need(boundaries(read(), jobs, policy, origin, steps) == records, 'changed chronology')
        return origin, records, report

    # Separate official readers per role. No retry, latest-attempt fallback or partial success.
    with ThreadPoolExecutor(max_workers=3) as pool:
        results = dict(zip(ROLES, pool.map(authenticate, ROLES)))
    origins = {k: v[0] for k, v in results.items()}
    records = results['oracle'][1]
    need(all(r[1] == records for r in results.values()), 'inconsistent boundary jobs')
    waves(origins)
    result = runner.check({k: v[2] for k, v in results.items()}, identity)
    need(provider.run_projection(read().get(path), policies['oracle']) == common, 'final run drift')
    need(observe() == (jobs, uploads, steps) and source() == identity, 'final source or attempt drift')
    now = datetime.now(timezone.utc)
    need(all(now < provider.time(o['artifactExpiresAt']) for o in origins.values()), 'expired artifact')
    return dict(source=identity, uploads=uploads, origins=origins, records=records, result=result)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    for key in ('pr', 'run', 'attempt', 'workflow', 'base', 'head', 'merge', 'branch', 'archives'):
        kind = int if key in ('pr', 'run', 'attempt', 'workflow') else Path if key == 'archives' else str
        parser.add_argument('--' + key, type=kind, required=True)
    print(json.dumps(verify(parser.parse_args()), indent=2))

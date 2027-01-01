"""No network, credential or Git access. Exercise the real provider projections and ZIP checks."""
from copy import deepcopy
from hashlib import sha256
from io import BytesIO
import json
from types import SimpleNamespace
import unittest
from unittest.mock import patch
from zipfile import ZipFile, ZipInfo

import readback as r


def stamp(s):
    return f'2025-01-01T00:00:{s:02d}Z'


class Archives(dict):
    def __truediv__(self, name):
        return SimpleNamespace(open=lambda mode: BytesIO(self[name]))


def fixture():
    a = SimpleNamespace(pr=42, run=123, attempt=2, workflow=21, branch='work/example',
                        base='a'*40, head='b'*40, merge='c'*40, archives=Archives())
    root = r.ROOT
    repo = dict(id=1400806405, full_name='adamnoden/architecture')
    pr = dict(number=a.pr, state='open', base=dict(sha=a.base, ref='main', repo=repo),
              head=dict(sha=a.head, ref=a.branch, repo=repo))
    common = dict(head_sha=a.head, head_branch=a.branch)
    passed = dict(status='completed', conclusion='success')
    run = root + '/actions/runs/123/attempts/2'
    jobs, artifacts, reads = [], [], []
    api = {
        root: repo, root + '/pulls/42': pr,
        root + '/git/ref/pull/42/merge': dict(ref='refs/pull/42/merge', object=dict(type='commit', sha=a.merge)),
        root + '/actions/workflows/21': dict(id=a.workflow, state='active', path=r.cold.WORKFLOW),
        run: dict(id=a.run, run_attempt=a.attempt, workflow_id=a.workflow, path=r.cold.WORKFLOW,
                  event='pull_request', repository=repo, head_repository=repo, pull_requests=[pr],
                  created_at=stamp(0), run_started_at=stamp(1), updated_at=stamp(55), **common, **passed)
    }

    def job(name, sequence, start, end):
        number = len(jobs) + 1
        steps = [dict(number=i, name=step, started_at=stamp(start+1), completed_at=stamp(start+1),
                      **passed) for i, step in enumerate(sequence, 1)]
        entry = dict(id=number, run_id=a.run, run_attempt=a.attempt, name=name,
                     started_at=stamp(start), completed_at=stamp(end), steps=steps, **common, **passed)
        jobs.append(entry)
        api[root + '/actions/jobs/' + str(number)] = deepcopy(entry)

    job(r.SOURCE, r.SOURCE_STEPS, 2, 9)
    for i, role in enumerate(r.ROLES, 100):
        start = 10 if role in ('core', 'rh-1', 'rh-2') else 25
        job('Native ' + role, r.WORKER_STEPS, start, start + 15)
        payload = json.dumps({'role': role}).encode()
        data = BytesIO()
        with ZipFile(data, 'w') as z:
            info = ZipInfo('cold.json')
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info, payload)
        raw = a.archives[role + '.zip'] = data.getvalue()
        digest = sha256(raw).hexdigest()
        entry = dict(id=i, name='affected-proof-123-2-' + role, digest='sha256:' + digest,
                     size_in_bytes=len(raw), expired=False, created_at=stamp(start+1),
                     updated_at=stamp(start+2), expires_at='2099-01-01T00:00:00Z',
                     workflow_run=dict(id=a.run, repository_id=repo['id'], head_repository_id=repo['id'], **common))
        artifacts.append(entry)
        api[root + '/actions/artifacts/' + str(i)] = deepcopy(entry)
        reads.append(f'Read {role} {i} {digest} {sha256(payload).hexdigest()}-{len(payload)}')
    job(r.COMPARE, r.START + ('Require all roles', 'Checkout', 'Setup Node', *reads,
                              'Compare native roles') + r.END, 41, 52)
    api[run + '/jobs?per_page=100&page=1'] = dict(total_count=len(jobs), jobs=jobs)
    api[root + '/actions/runs/123/artifacts?per_page=100&page=1'] = dict(total_count=6, artifacts=artifacts)
    return a, api, jobs


class Controls(unittest.TestCase):
    def verify(self, a, api):
        fake = SimpleNamespace(get=lambda path: deepcopy(api[path]))
        with patch.object(r.provider, '_GithubReadAPI', return_value=fake), \
             patch.object(r, 'os', SimpleNamespace(environ={'GITHUB_TOKEN': 'fixture'})), \
             patch.object(r.cold, 'source', return_value={'merge': a.merge}), \
             patch.object(r.runner, 'check', side_effect=lambda reports, source: reports):
            return r.verify(a)

    def test_complete(self):
        a, api, _ = fixture()
        got = self.verify(a, api)
        self.assertEqual(got['result'], {role: {'role': role} for role in r.ROLES})
        self.assertEqual(len(got['origins']), 6)
        self.assertEqual(got['records'][r.COMPARE]['jobId'], 8)
        self.assertTrue(all(not v['reuseAuthorized'] for v in got['origins'].values()))

    def test_predecessors(self):
        for first, second in [('core', 'oracle'), ('rh-1', 'rh-3'), ('rh-2', 'rh-4')]:
            a, api, jobs = fixture()
            job = next(j for j in jobs if j['name'] == 'Native ' + first)
            job['completed_at'] = stamp(26)
            api[r.ROOT + '/actions/jobs/' + str(job['id'])] = deepcopy(job)
            with self.subTest(edge=(first, second)), self.assertRaisesRegex(ValueError, 'overlapping waves'):
                self.verify(a, api)

    def test_origin_and_commitment_refusals(self):
        for fault in ('artifact', 'attempt', 'comparator', 'source', 'zip', 'ordering', 'duplicate',
                      'missing', 'extra', 'merge', 'expired', 'before upload', 'early compare'):
            a, api, jobs = fixture()
            steps = jobs[-1]['steps']
            if fault == 'artifact':
                api[r.ROOT + '/actions/artifacts/101']['size_in_bytes'] += 1
            elif fault == 'attempt':
                api[r.ROOT + '/actions/jobs/3']['run_attempt'] = 1
            elif fault == 'comparator':
                api[r.ROOT + '/actions/jobs/8']['steps'][4]['conclusion'] = 'skipped'
            elif fault == 'source':
                api[r.ROOT + '/actions/jobs/1']['head_sha'] = 'd'*40
            elif fault == 'zip':
                raw = a.archives['oracle.zip']
                a.archives['oracle.zip'] = b'X' + raw[1:]
            elif fault == 'ordering':
                steps[4], steps[5] = steps[5], steps[4]
            elif fault == 'duplicate':
                steps[5]['name'] = steps[5]['name'].replace(' 101 ', ' 100 ')
            elif fault == 'missing':
                del steps[5]
            elif fault == 'extra':
                steps.append(dict(name='unreviewed'))
            elif fault == 'merge':
                api[r.ROOT + '/git/ref/pull/42/merge']['object']['sha'] = a.head
            elif fault == 'expired':
                api[r.ROOT + '/actions/artifacts/103']['expired'] = True
            elif fault == 'before upload':
                api[r.ROOT + '/actions/artifacts/102']['created_at'] = stamp(10)
            elif fault == 'early compare':
                jobs[-1]['started_at'] = stamp(39)
                api[r.ROOT + '/actions/jobs/8'] = deepcopy(jobs[-1])
            with self.subTest(fault=fault), self.assertRaises(ValueError):
                self.verify(a, api)


if __name__ == '__main__':
    unittest.main()

"""Verify a completed PR attempt from a clean, independently reviewed checkout.

Use the reviewer's base/head and fetched refs/pull/N/merge. No receipt field
selects a provider endpoint or a checkout. Even equivalence stays FULL_COLD.
"""
import argparse
from dataclasses import replace
import json
import math
import os
from pathlib import Path
import re
import time

import effects
import provider
from pilot import COMMANDS, PROJECTION_ENV, INPUTS, baseline_hash, check_stdout, git, need, sha
from strict_zip import ExpectedMember, verify_zip_bytes

REPO = "adamnoden/architecture"
REPO_ID = 1400806405
WORKFLOW = ".github/workflows/shadow-affected-proof.yml"
STEPS = ("Set up job", "Checkout", "Node", "Python", "Install", "Controls", "Compare",
         "Upload", "Post Python", "Post Node", "Post Checkout", "Complete job")
LEDGER_STEPS = ("Set up job", "Record shadow disposition", "Complete job")
LIMIT = 8 * 1024 * 1024


def checkout(base, head, merge, pr, branch, run, attempt):
    need(all(provider.valid_sha(s) for s in (base, head, merge)) and len({base, head, merge}) == 3,
         "invalid source tuple")
    need(all(provider.posid(n) for n in (pr, run, attempt)), "invalid PR/run")
    need(all(row.startswith("H ") for row in git("ls-files", "-v", "-z").split("\0") if row),
         "hidden index state")
    need(git("show", "-s", "--format=%P", merge) == base + " " + head, "wrong synthetic parents")
    need(git("rev-parse", "HEAD") == merge and not git("status", "--porcelain", "-uall"), "dirty or wrong checkout")
    need(git("merge-base", base, head) == base and git("rev-parse", head + "^{tree}") == git("write-tree"),
         "requires exact current base and reviewed resulting tree")
    return dict(repository=REPO, pr=pr, branch=branch, base=base, head=head, merge=merge,
                tree=git("write-tree"), workflow=git("rev-parse", "HEAD:" + WORKFLOW),
                run=run, attempt=attempt, event="pull_request")


def context():
    env = os.environ
    event = provider.strict_json(Path(env["GITHUB_EVENT_PATH"]).read_bytes())
    pr = event["pull_request"]
    for repo in (event["repository"], pr["head"]["repo"], pr["base"]["repo"]):
        need(repo["id"] == REPO_ID and repo["full_name"] == REPO, "wrong repository")
    ref = f"refs/pull/{pr['number']}/merge"
    need(env["GITHUB_EVENT_NAME"] == "pull_request" and pr["base"]["ref"] == "main"
         and env["GITHUB_REF"] == ref and env["GITHUB_WORKFLOW_REF"] == REPO + "/" + WORKFLOW + "@" + ref
         and env["GITHUB_SHA"] == env["GITHUB_WORKFLOW_SHA"], "wrong workflow context")
    return checkout(pr["base"]["sha"], pr["head"]["sha"], env["GITHUB_SHA"], pr["number"],
                    pr["head"]["ref"], int(env["GITHUB_RUN_ID"]), int(env["GITHUB_RUN_ATTEMPT"]))


def check_report(raw, expected):
    doc = provider.strict_json(raw)
    need(set(doc) == {"schema", "decision", "reuseAuthorized", "source", "kernel", "machine", "roles", "baseline"}
         and doc["schema"] == "affected-proof-cold-shadow/2" and doc["decision"] == "FULL_COLD"
         and doc["reuseAuthorized"] is False and doc["source"] == expected and doc["machine"] == "x86_64"
         and set(doc["roles"]) == set(COMMANDS), "wrong source, scope or authority")
    durations = {}
    inventory = {}
    for role, argv in COMMANDS.items():
        result = doc["roles"][role]
        need(set(result) == {"argv", "version", "inputs", "ordinary", "projected", "observation", "projectionSeconds"},
             "role fields")
        isolated = result["projected"]
        need(set(isolated) == {"exit", "stdout", "stderr", "seconds", "image", "files", "environment"},
             "projected result fields")
        need(set(result["ordinary"]) == {"exit", "stdout", "stderr", "seconds", "scratchSummary"},
             "ordinary result fields")
        need(result["argv"] == argv and isolated["environment"] == PROJECTION_ENV[role], "wrong command or environment")
        pattern = r"v24\.\d+\.\d+" if role == "identity" else r"Python 3\.12\.\d+"
        need(re.fullmatch(pattern, result["version"]), "wrong runtime")
        files = isolated["files"]
        need("bin/" + argv[0] in files and all(k.startswith(("bin/", "lib/", "lib64/", "usr/lib/",
              "opt/hostedtoolcache/", "src/")) and ".." not in k.split("/") and provider.valid_digest(v[0])
              and v[1] in (420, 493) for k, v in files.items()), "invalid projected manifest")
        need({k[4:]:v for k,v in files.items() if k.startswith("src/")} == result["inputs"]
             and {k:v[0] for k,v in result["inputs"].items()} == INPUTS[role], "source or dependency drift")
        inventory[role] = dict(inputs=result["inputs"], version=result["version"],
                               runtime={k:v for k,v in files.items() if not k.startswith("src/")})
        for kind in ("ordinary", "projected"):
            run = result[kind]
            need(type(run["exit"]) is int and run["exit"] == 0 and run["stderr"] == ""
                 and type(run["seconds"]) in (int, float) and math.isfinite(run["seconds"])
                 and 0 < run["seconds"] <= 901, "unsuccessful or untimed command")
            check_stdout(role, run["stdout"].encode())
            durations[role + "/" + kind] = run["seconds"]
        effects.validate_trace(result["observation"]["trace"])
        effects.validate(result["observation"], INPUTS[role], argv[-1] if role == "identity" else argv[2],
                         result["ordinary"]["seconds"])
        effects.validate_scratch_summary(result["ordinary"]["scratchSummary"], result["observation"])
        need(type(result["projectionSeconds"]) in (float, int)
             and isolated["seconds"] <= result["projectionSeconds"] < 2400, "projection duration")
        durations[role + "/observedWall"] = result["observation"]["elapsedSeconds"]
        durations[role + "/projectionWall"] = result["projectionSeconds"]
    need(doc["roles"]["identity"]["observation"]["checkout"] ==
         doc["roles"]["outward"]["observation"]["checkout"], "checkout drift between roles")
    need(baseline_hash(inventory) == doc["baseline"], "pre-execution runtime or input mismatch")
    return durations


def check_live_pr(api, root, args):
    # REST 2026-03-10 omits merge_commit_sha from the pull response.
    # Bind the current provider merge ref as well as the submitted tuple.
    pull = api.get(root + "/pulls/" + str(args.pr))
    ref = api.get(root + f"/git/ref/pull/{args.pr}/merge")
    need(ref["ref"] == f"refs/pull/{args.pr}/merge" and ref["object"]["type"] == "commit"
         and ref["object"]["sha"] == args.merge and pull["number"] == args.pr
         and pull["state"] == "open" and pull["base"]["ref"] == "main"
         and pull["head"]["sha"] == args.head and pull["base"]["sha"] == args.base
         and pull["head"]["ref"] == args.branch, "stale PR")


def ledger_projection(ledger, policy, origin):
    need(provider.posid(ledger.get("id")) and ledger["id"] != policy.job_id,
         "wrong ledger job ID")
    ledger_policy = replace(policy, job_id=ledger["id"], job_name=ledger["name"],
                            step_names=LEDGER_STEPS)
    result = provider.job_projection(ledger, ledger_policy, origin)
    need(provider.time(origin["jobCompletedAt"]) <= provider.time(result["jobStartedAt"]),
         "ledger began before its cold dependency completed")
    return result


def check_ledger(api, root, path, ledger, policy, origin):
    expected = ledger_projection(ledger, policy, origin)
    jobs = provider.pages(api, path, "jobs")
    need(len(jobs) == 2 and {job["id"] for job in jobs} == {policy.job_id, ledger["id"]},
         "ledger attempt job set changed")
    current = next(job for job in jobs if job["id"] == ledger["id"])
    need(ledger_projection(current, policy, origin) == expected, "ledger attempt readback changed")
    numeric = api.get(root + "/actions/jobs/" + str(ledger["id"]))
    need(ledger_projection(numeric, policy, origin) == expected, "numeric ledger readback changed")
    return expected


def verify(args):
    source = checkout(args.base, args.head, args.merge, args.pr, args.branch, args.run, args.attempt)
    api = provider._GithubReadAPI(os.environ["GITHUB_TOKEN"])
    root = "/repos/" + REPO
    check_live_pr(api, root, args)
    path = root + f"/actions/runs/{args.run}/attempts/{args.attempt}/jobs"
    jobs = provider.pages(api, path, "jobs")
    need(len(jobs) == 2, "unexpected job set")
    cold, ledger = sorted(jobs, key=lambda j:j["name"])
    need(cold["name"] == "Cold comparison", "wrong cold job")
    # Independent of the artifact listing: job name comes directly from the
    # reviewed needs outputs, including the pre-upload raw member commitment.
    match = re.fullmatch(r"Ledger (\d+) (?:sha256:)?([a-f0-9]{64}) ([a-f0-9]{64})-(\d+)", ledger["name"])
    need(match, "missing upload identity")
    aid, digest, member, length = match.groups()
    policy = provider.OriginPolicy(REPO, REPO_ID, args.workflow, WORKFLOW, WORKFLOW, "pull_request",
        args.run, args.attempt, args.head, args.branch, args.pr, args.base, cold["id"],
        cold["name"], "pilot", STEPS, "Compare", "Upload")
    with args.archive.open("rb") as stream:
        raw = stream.read(LIMIT + 1)
    need(0 < len(raw) <= LIMIT and sha(raw) == digest, "archive digest mismatch")
    upload = provider.UploadIdentity(int(aid), digest, len(raw))
    origin = provider.read_origin_metadata(os.environ["GITHUB_TOKEN"], policy, upload)
    ledger_receipt = check_ledger(api, root, path, ledger, policy, origin)
    members = verify_zip_bytes(raw, len(raw), digest, {"cold.json": ExpectedMember(int(length), member)})
    timings = check_report(members["cold.json"], source)
    need(check_ledger(api, root, path, ledger, policy, origin) == ledger_receipt,
         "ledger changed during archive verification")
    need(source == checkout(args.base, args.head, args.merge, args.pr, args.branch, args.run, args.attempt),
         "source drift")
    check_live_pr(provider._GithubReadAPI(os.environ["GITHUB_TOKEN"]), root, args)
    return dict(origin=origin, ledger=ledger_receipt, sources=source, seconds=timings, memberSHA256=member)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    for name in ("base", "head", "merge", "branch"):
        parser.add_argument("--" + name, required=True)
    for name in ("pr", "workflow", "run", "attempt"):
        parser.add_argument("--" + name, required=True, type=int)
    parser.add_argument("archive", type=Path)
    start = time.monotonic()
    try:
        evidence = verify(parser.parse_args())
    except Exception:
        print('{"decision":"FULL_COLD","verified":false}')
        raise
    print(json.dumps(dict(decision="FULL_COLD", verified=True, evidence=evidence,
                          verificationSeconds=time.monotonic()-start), indent=2))

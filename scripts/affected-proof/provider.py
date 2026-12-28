"""Private attempt-specific GitHub provider metadata reader (not proof admission).

Official read-only REST GET, no credentials in outputs. Outer trusted checkout,
workflow/action source policy and upload-ledger authentication remain independent.
No artifact download, source mutation or protected status change.
"""
from dataclasses import dataclass
from datetime import datetime, timezone, timedelta
import json
import re
import urllib.request
import urllib.error
import time as clock

class ProviderRefused(ValueError):
    pass

def need(value, message):
    if not value:
        raise ProviderRefused(message)

SHA40=re.compile(r"[0-9a-f]{40}\Z")
SHA64=re.compile(r"[0-9a-f]{64}\Z")
REPO=re.compile(r"[A-Za-z0-9-]+/[A-Za-z0-9_.-]+\Z")
ROLE=re.compile(r"[a-z][a-z0-9-]{0,63}\Z")
WORKFLOW=re.compile(r"\.github/workflows/[A-Za-z0-9_.-]+\.ya?ml\Z")
REF=re.compile(r"[A-Za-z0-9_./-]{1,200}\Z")
UTC_TIME=re.compile(r"\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)\Z")
API="https://api.github.com"
VERSION="2026-03-10"
MAX_BODY=8*1024*1024

def posid(v):
    return type(v) is int and 0<v<2**63

def valid_sha(v):
    return type(v) is str and bool(SHA40.fullmatch(v))

def valid_digest(v):
    return type(v) is str and bool(SHA64.fullmatch(v))

def get_object(value,label):
    need(type(value) is dict,label+" is not an object")
    return value

def val(obj,key):
    return get_object(obj,"API record").get(key)

def time(v):
    need(type(v) is str and UTC_TIME.fullmatch(v),"malformed provider timestamp")
    try:
        d=datetime.fromisoformat(v.replace("Z","+00:00"))
    except ValueError as e:
        raise ProviderRefused("invalid provider calendar timestamp") from e
    need(d.tzinfo is not None,"provider timestamp lacks timezone")
    return d.astimezone(timezone.utc)

def iso(v):
    return v.isoformat(timespec="milliseconds").replace("+00:00","Z")

def dt(v):
    if type(v) is not datetime or v.tzinfo is None:
        raise ProviderRefused("missing independent current UTC time")
    return v.astimezone(timezone.utc)

def no_duplicate_pairs(pairs):
    out={}
    for k,v in pairs:
        need(k not in out,"duplicate provider JSON key")
        out[k]=v
    return out

def no_constant(_):
    raise ProviderRefused("non-finite provider JSON constant")

def strict_json(raw):
    need(type(raw) is bytes and len(raw)<=MAX_BODY,"provider body exceeds bound")
    try:
        return json.loads(raw.decode("utf-8",errors="strict"),object_pairs_hook=no_duplicate_pairs,parse_constant=no_constant)
    except (UnicodeError, json.JSONDecodeError, RecursionError, ValueError) as e:
        if isinstance(e,ProviderRefused):
            raise
        raise ProviderRefused("malformed provider JSON") from None

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ProviderRefused("provider metadata redirect refused")

class _GithubReadAPI:
    def __init__(self, token):
        need(type(token) is str and 16<=len(token)<=4096 and token.isascii() and not any(c.isspace() for c in token),"missing or malformed GitHub read token")
        self.__token=token
        self.__opener=urllib.request.build_opener(urllib.request.ProxyHandler(),NoRedirect())
        self.__deadline=clock.monotonic()+30
    def get(self,path):
        need(type(path) is str and re.fullmatch(r"/repos/[A-Za-z0-9-]+/[A-Za-z0-9_.-]+(?:/[A-Za-z0-9_.-]+)*(?:\?per_page=100&page=[1-9][0-9]*)?",path),"unexpected API request path")
        need(not any(k in (".","..") for k in path.split("?")[0].split("/")),"invalid API path")
        request=urllib.request.Request(API+path,method="GET",headers={"Accept":"application/vnd.github+json","Authorization":"Bearer "+self.__token,"X-GitHub-Api-Version":VERSION,"Accept-Encoding":"identity","User-Agent":"affected-proof-shadow-readback/1"})
        try:
            remaining=self.__deadline-clock.monotonic()
            need(remaining>0,"provider metadata deadline exceeded; cold fallback")
            with self.__opener.open(request,timeout=min(5,remaining)) as response:
                need(response.status==200 and response.geturl()==API+path,"unexpected provider response or redirect")
                need(response.headers.get_content_type()=="application/json","unexpected provider response type")
                chunks=[];size=0
                while True:
                    need(clock.monotonic()<self.__deadline,"provider metadata deadline exceeded; cold fallback")
                    chunk=response.read1(min(65536,MAX_BODY+1-size))
                    if not chunk: break
                    size+=len(chunk)
                    need(size<=MAX_BODY,"provider body exceeds bound")
                    chunks.append(chunk)
                need(clock.monotonic()<self.__deadline,"provider metadata deadline exceeded; cold fallback")
                body=b"".join(chunks)
        except urllib.error.HTTPError as e:
            raise ProviderRefused("provider HTTP "+str(e.code)+"; cold fallback") from None
        except (urllib.error.URLError, TimeoutError, OSError):
            raise ProviderRefused("provider transport unavailable; cold fallback") from None
        return strict_json(body)

@dataclass(frozen=True)
class OriginPolicy:
    repository: str
    repo_id: int
    workflow_id: int
    workflow_path: str
    run_path: str
    event: str
    run_id: int
    attempt: int
    provider_head_sha: str
    head_branch: str
    pr_number: int | None
    pr_base_sha: str | None
    job_id: int
    job_name: str
    role: str
    step_names: tuple[str,...]
    execute_step: str
    upload_step: str

@dataclass(frozen=True)
class UploadIdentity:
    # MUST come from independently authenticated reviewed origin ledger/needs
    # output; these fields do not independently authenticate that ledger.
    artifact_id: int
    sha256: str
    size: int

def check_policy(p,u):
    need(type(p) is OriginPolicy and type(u) is UploadIdentity,"unsupported policy/upload identity")
    need(type(p.repository) is str and REPO.fullmatch(p.repository) and not any(k in ('.','..') for k in p.repository.split('/')) and all(posid(x) for x in (p.repo_id,p.workflow_id,p.run_id,p.attempt,p.job_id,u.artifact_id)),"invalid exact provider identifiers")
    need(type(p.workflow_path) is str and WORKFLOW.fullmatch(p.workflow_path),"invalid reviewed workflow path")
    need(type(p.run_path) is str and (p.run_path==p.workflow_path or p.run_path.startswith(p.workflow_path+"@") and REF.fullmatch(p.run_path[len(p.workflow_path)+1:])),"invalid exact run path")
    need(type(p.head_branch) is str and REF.fullmatch(p.head_branch) and ".." not in p.head_branch and not p.head_branch.startswith("/") and not p.head_branch.endswith("/") and valid_sha(p.provider_head_sha),"invalid reviewed provider head/ref")
    need(p.event in ("pull_request","workflow_dispatch"),"unreviewed event kind")
    need((p.event=="pull_request" and posid(p.pr_number) and valid_sha(p.pr_base_sha)) or (p.event=="workflow_dispatch" and p.pr_number is None and p.pr_base_sha is None),"invalid reviewed PR tuple")
    need(type(p.role) is str and ROLE.fullmatch(p.role) and type(p.job_name) is str and p.job_name,"invalid role/job name")
    need(type(p.step_names) is tuple and 0<len(p.step_names)<=256 and all(type(x) is str and x for x in p.step_names) and len(set(p.step_names))==len(p.step_names) and p.execute_step in p.step_names and p.upload_step in p.step_names and p.step_names.index(p.execute_step)<p.step_names.index(p.upload_step),"invalid exact step contract")
    need(valid_digest(u.sha256) and type(u.size) is int and 0<u.size<=32*1024*1024,"invalid independently supplied upload digest/size")

def pages(api,path,field):
    rows=[];total=None;ids=set()
    for n in range(1,21):
        j=get_object(api.get(path+"?per_page=100&page="+str(n)),"provider page")
        t=j.get("total_count"); part=j.get(field)
        need(type(t) is int and 0<=t<=2000 and type(part) is list and len(part)<=100,"malformed provider page")
        if total is None: total=t
        need(t==total,"provider pagination count changed")
        for row in part:
            k=val(row,"id");need(posid(k) and k not in ids,"duplicate/invalid provider list ID")
            ids.add(k);rows.append(row)
        need(len(rows)<=total,"provider pagination overflow")
        if len(rows)==total: return rows
        need(len(part)==100,"incomplete provider pagination")
    raise ProviderRefused("provider pagination exceeded bound")

def run_projection(run,p):
    need(val(run,"id")==p.run_id and type(val(run,"id")) is int and val(run,"run_attempt")==p.attempt and type(val(run,"run_attempt")) is int and val(run,"workflow_id")==p.workflow_id and type(val(run,"workflow_id")) is int,"wrong origin run/attempt/workflow ID")
    need(val(run,"path")==p.run_path and val(run,"event")==p.event and val(run,"head_sha")==p.provider_head_sha and val(run,"head_branch")==p.head_branch,"wrong origin workflow/ref/head")
    need(val(run,"status")=="completed" and val(run,"conclusion")=="success","origin attempt not complete success")
    for k in ("repository","head_repository"):
        r=val(run,k)
        need(val(r,"id")==p.repo_id and type(val(r,"id")) is int and val(r,"full_name")==p.repository,"origin repository identity differs")
    prs=val(run,"pull_requests")
    need(type(prs) is list,"missing provider PR relation")
    if p.event=="pull_request":
        need(len(prs)==1 and val(prs[0],"number")==p.pr_number and type(val(prs[0],"number")) is int,"wrong provider PR number")
        q=prs[0]
        need(val(val(q,"base"),"sha")==p.pr_base_sha and val(val(q,"head"),"sha")==p.provider_head_sha,"wrong provider PR base/head tuple")
        for k in ("base","head"):
            need(val(val(val(q,k),"repo"),"id")==p.repo_id and type(val(val(val(q,k),"repo"),"id")) is int,"wrong provider PR repository")
    else: need(prs==[],"unexpected manual run PR relation")
    created=time(val(run,"created_at"));start=time(val(run,"run_started_at"));updated=time(val(run,"updated_at"))
    need(created<=start<=updated,"invalid attempt chronology")
    # updated_at is a provider upper bound, NOT a reported completed_at.
    return {"runId":p.run_id,"attempt":p.attempt,"workflowId":p.workflow_id,"repoId":p.repo_id,"event":p.event,
            "workflowPath":p.workflow_path,"runPath":p.run_path,"providerHead":p.provider_head_sha,"headBranch":p.head_branch,
            "prNumber":p.pr_number,"providerPrBase":p.pr_base_sha,"runStartedAt":iso(start),"runUpdatedAt":iso(updated)}

def job_projection(job,p,r):
    need(val(job,"id")==p.job_id and type(val(job,"id")) is int and val(job,"run_id")==p.run_id and type(val(job,"run_id")) is int and val(job,"name")==p.job_name,"wrong origin job identity")
    need(val(job,"status")=="completed" and val(job,"conclusion")=="success" and val(job,"head_sha")==p.provider_head_sha and val(job,"head_branch")==p.head_branch,"wrong origin job head/status")
    start=time(val(job,"started_at"));end=time(val(job,"completed_at"));run_start=time(r["runStartedAt"])
    need(run_start<=start<=end<=time(r["runUpdatedAt"]),"origin job outside attempt chronology")
    if "run_attempt" in job:
        need(type(job["run_attempt"]) is int and job["run_attempt"]==p.attempt,"job belongs to another attempt")
        attempt_proof="EXACT_ATTEMPT_ENDPOINT_PLUS_EXPLICIT_JOB_FIELD"
    else:
        # Documented job responses may lack run_attempt. Require both exact
        # attempt endpoint membership and a strictly later start (no same-tick
        # ambiguity) and recheck by numeric job ID. No latest-job fallback.
        need(start>run_start,"job attempt missing and start not strictly after attempt start")
        attempt_proof="EXACT_ATTEMPT_ENDPOINT_PLUS_STRICT_START"
    steps=val(job,"steps")
    need(type(steps) is list and tuple(val(s,"name") for s in steps)==p.step_names,"missing/duplicate/reordered reviewed job steps")
    out=[];previous=start;number=0
    for s in steps:
        n=val(s,"number")
        need(type(n) is int and n>number and val(s,"status")=="completed" and val(s,"conclusion")=="success","unsuccessful step or invalid number")
        a=time(val(s,"started_at"));b=time(val(s,"completed_at"))
        need(previous<=a<=b<=end,"step chronology outside job")
        out.append({"name":s["name"],"number":n,"startedAt":iso(a),"completedAt":iso(b)})
        previous=b;number=n
    return {"jobId":p.job_id,"jobName":p.job_name,"jobStartedAt":iso(start),"jobCompletedAt":iso(end),"attemptProof":attempt_proof,"steps":out}

def artifact_projection(a,p,u,j,now):
    name=f"affected-proof-{p.run_id}-{p.attempt}-{p.role}"
    need(val(a,"id")==u.artifact_id and type(val(a,"id")) is int and val(a,"name")==name and val(a,"expired") is False,"wrong or expired role artifact")
    need(val(a,"digest")=="sha256:"+u.sha256 and val(a,"size_in_bytes")==u.size and type(val(a,"size_in_bytes")) is int,"provider artifact differs from authenticated upload identity")
    w=val(a,"workflow_run")
    for k,v in (("id",p.run_id),("repository_id",p.repo_id),("head_repository_id",p.repo_id)):
        need(val(w,k)==v and type(val(w,k)) is int,"artifact origin repository/run mismatch")
    need(val(w,"head_sha")==p.provider_head_sha and val(w,"head_branch")==p.head_branch,"artifact origin head/ref mismatch")
    created_raw=val(a,"created_at");created=time(created_raw);updated=time(val(a,"updated_at"));expires=time(val(a,"expires_at"))
    need(created<=updated<=now<expires,"artifact chronology/expiration invalid")
    step=next(s for s in j["steps"] if s["name"]==p.upload_step)
    begin=time(step["startedAt"]);end=time(step["completedAt"])
    # Provider artifact timestamps may be whole seconds. Round upload bounds
    # only when literal artifact timestamp has no fractional precision.
    whole="." not in created_raw
    lo=begin.replace(microsecond=0) if whole else begin
    hi=end.replace(microsecond=0)+(timedelta(seconds=1) if end.microsecond else timedelta()) if whole else end
    need(time(j["jobStartedAt"])<=created<=time(j["jobCompletedAt"]) and lo<=created<=hi,"artifact created outside actual role upload interval")
    return {"artifactId":u.artifact_id,"artifactName":name,"archiveSHA256":u.sha256,"archiveSize":u.size,
            "artifactCreatedAt":iso(created),"artifactUpdatedAt":iso(updated),"artifactExpiresAt":iso(expires),
            "uploadStartedAt":iso(begin),"uploadCompletedAt":iso(end)}

def _read(api,p,u,now):
    check_policy(p,u);now=dt(now)
    root="/repos/"+p.repository
    repo=get_object(api.get(root),"repository")
    need(val(repo,"id")==p.repo_id and type(val(repo,"id")) is int and val(repo,"full_name")==p.repository,"repository numeric identity differs")
    workflow=get_object(api.get(root+f"/actions/workflows/{p.workflow_id}"),"workflow")
    need(val(workflow,"id")==p.workflow_id and type(val(workflow,"id")) is int and val(workflow,"path")==p.workflow_path and val(workflow,"state")=="active","workflow ID/path/state differs")
    runpath=root+f"/actions/runs/{p.run_id}/attempts/{p.attempt}"
    # NEVER call /runs/{id}/jobs or /runs/{id} for reuse authority.
    r=run_projection(api.get(runpath),p)
    need(time(r["runUpdatedAt"])<=now,"origin attempt metadata is in future")
    jobs=pages(api,runpath+"/jobs","jobs")
    named=[x for x in jobs if val(x,"name")==p.job_name]
    need(len(named)==1 and val(named[0],"id")==p.job_id,"missing/duplicate/wrong job in exact attempt")
    j=job_projection(named[0],p,r)
    jobpath=root+f"/actions/jobs/{p.job_id}"
    need(job_projection(api.get(jobpath),p,r)==j,"numeric job readback differs from attempt listing")
    run_artifacts=root+f"/actions/runs/{p.run_id}/artifacts"
    artifacts=pages(api,run_artifacts,"artifacts")
    name=f"affected-proof-{p.run_id}-{p.attempt}-{p.role}"
    named=[x for x in artifacts if val(x,"name")==name]
    need(len(named)==1 and val(named[0],"id")==u.artifact_id,"missing/duplicate role artifact in run listing")
    a=artifact_projection(named[0],p,u,j,now)
    artifactpath=root+f"/actions/artifacts/{u.artifact_id}"
    need(artifact_projection(api.get(artifactpath),p,u,j,now)==a,"numeric artifact readback differs from run listing")
    # Read origin attempt and numeric job/artifact one more time; completed
    # facts must remain exact under concurrent API mutation/expiry.
    need(run_projection(api.get(runpath),p)==r,"origin attempt changed during authentication")
    need(job_projection(api.get(jobpath),p,r)==j,"origin job changed during authentication")
    need(artifact_projection(api.get(artifactpath),p,u,j,now)==a,"origin artifact changed during authentication")
    need(sorted(pages(api,runpath+"/jobs","jobs"),key=lambda x:x['id'])==sorted(jobs,key=lambda x:x['id']),"attempt job inventory changed during authentication")
    need(sorted(pages(api,run_artifacts,"artifacts"),key=lambda x:x['id'])==sorted(artifacts,key=lambda x:x['id']),"artifact inventory changed during authentication")
    execute=next(s for s in j["steps"] if s["name"]==p.execute_step)
    return {"schema":"affected-proof-provider-readback/1","role":p.role,**r,**j,**a,
            "executeStartedAt":execute["startedAt"],"executeCompletedAt":execute["completedAt"],
            "outerCheckoutSourceAuthorityRequired":True,"uploadLedgerAuthenticationRequired":True,
            "rawArchiveVerificationRequired":True,"protectedAdmission":False,"reuseAuthorized":False}

def read_origin_metadata(token,p,u):
    """Live official API read only. Independently authenticate p/u before use."""
    result=_read(_GithubReadAPI(token),p,u,datetime.now(timezone.utc))
    need(datetime.now(timezone.utc)<time(result['artifactExpiresAt']),"artifact expired during authentication")
    return result

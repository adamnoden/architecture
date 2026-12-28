"""Native in-memory mocked official-API fixture; zero actual network calls."""
import copy
import sys
import json
from dataclasses import replace
from provider import *
from provider import _read, _GithubReadAPI

def D(x): return x*64
def S(x): return x*40
def T(s): return f"2026-12-27T13:00:{s:02d}Z"
NOW=datetime(2026,12,27,13,1,tzinfo=timezone.utc)
P=OriginPolicy("adamnoden/architecture",1400806405,381319736,".github/workflows/affected-proof.yml",
               ".github/workflows/affected-proof.yml@work/pilot","pull_request",10001,2,S("a"),"work/pilot",1904,S("b"),
               20001,"Identity cold shadow","identity-cold",("Set up job","Checkout","Execute exact proof","Upload receipt","Complete job"),
               "Execute exact proof","Upload receipt")
U=UploadIdentity(30001,D("c"),610)
PREFIX="/repos/"+P.repository
RUN=PREFIX+f"/actions/runs/{P.run_id}/attempts/{P.attempt}"
JOBS=RUN+"/jobs"
ARTIFACTS=PREFIX+f"/actions/runs/{P.run_id}/artifacts"
JOB=PREFIX+f"/actions/jobs/{P.job_id}"
ARTIFACT=PREFIX+f"/actions/artifacts/{U.artifact_id}"
WORKFLOW=PREFIX+f"/actions/workflows/{P.workflow_id}"
NAME=f"affected-proof-{P.run_id}-{P.attempt}-{P.role}"
REPOSITORY={"id":P.repo_id,"full_name":P.repository}
RUN_OBJECT={"id":P.run_id,"run_attempt":P.attempt,"workflow_id":P.workflow_id,"path":P.run_path,"event":P.event,
            "head_sha":P.provider_head_sha,"head_branch":P.head_branch,"status":"completed","conclusion":"success",
            "repository":REPOSITORY,"head_repository":REPOSITORY,
            "pull_requests":[{"number":P.pr_number,"base":{"sha":P.pr_base_sha,"repo":{"id":P.repo_id}},"head":{"sha":P.provider_head_sha,"repo":{"id":P.repo_id}}}],
            "created_at":T(0),"run_started_at":T(2),"updated_at":T(30)}
STEPS=[{"name":name,"number":n+1,"status":"completed","conclusion":"success","started_at":T(a),"completed_at":T(b)}
       for n,(name,a,b) in enumerate(zip(P.step_names,[4,5,8,17,22],[5,8,16,21,23]))]
JOB_OBJECT={"id":P.job_id,"run_id":P.run_id,"run_attempt":P.attempt,"name":P.job_name,"status":"completed","conclusion":"success",
            "head_sha":P.provider_head_sha,"head_branch":P.head_branch,"started_at":T(3),"completed_at":T(24),"steps":STEPS}
ARTIFACT_OBJECT={"id":U.artifact_id,"name":NAME,"expired":False,"digest":"sha256:"+U.sha256,"size_in_bytes":U.size,
                 "workflow_run":{"id":P.run_id,"repository_id":P.repo_id,"head_repository_id":P.repo_id,"head_sha":P.provider_head_sha,"head_branch":P.head_branch},
                 "created_at":T(19),"updated_at":T(20),"expires_at":"2027-01-03T00:00:00Z"}
OLD_ARTIFACT={"id":30000,"name":"affected-proof-10001-1-identity-cold","digest":"sha256:"+D("d"),"size_in_bytes":200,"expired":False}
def base_map():
    return copy.deepcopy({PREFIX:REPOSITORY,WORKFLOW:{"id":P.workflow_id,"path":P.workflow_path,"state":"active"},RUN:RUN_OBJECT,
                          JOBS+"?per_page=100&page=1":{"total_count":1,"jobs":[JOB_OBJECT]},JOB:JOB_OBJECT,
                          ARTIFACTS+"?per_page=100&page=1":{"total_count":2,"artifacts":[ARTIFACT_OBJECT,OLD_ARTIFACT]},ARTIFACT:ARTIFACT_OBJECT})
class API:
    def __init__(self, m, drift=None):
        self.m=m;self.calls=[];self.drift=drift
    def get(self,path):
        self.calls.append(path)
        if path not in self.m: raise ProviderRefused("unexpected endpoint in exact fixture: "+path)
        v=copy.deepcopy(self.m[path])
        if self.drift: self.drift(path,self.calls.count(path),v)
        return v
def jobs(m):return m[JOBS+"?per_page=100&page=1"]
def arts(m):return m[ARTIFACTS+"?per_page=100&page=1"]
def bothjob(m,f):
    # copy.deepcopy base_map preserves aliases within graph, so applying once
    # mutates both listing + detail. Explicit separate copy for one-sided faults.
    f(m[JOB])
def bothartifact(m,f): f(m[ARTIFACT])
def evaluate(m=None,p=P,u=U,drift=None,now=NOW):
    a=API(base_map() if m is None else m,drift)
    result=_read(a,p,u,now)
    if any(q in a.calls for q in (PREFIX+f"/actions/runs/{p.run_id}/jobs",PREFIX+f"/actions/runs/{p.run_id}")):
        raise AssertionError("latest endpoint used")
    if result["reuseAuthorized"] or result["protectedAdmission"] or not result["outerCheckoutSourceAuthorityRequired"]:raise AssertionError("false proof admission")
    return result,a.calls
positives=[]
negatives=[]
def good(label,m=None,p=P,u=U):
    r,calls=evaluate(m,p,u);positives.append({"name":label,"attemptProof":r["attemptProof"],"calls":calls})
    return r
def reject(label,call):
    try: call()
    except ProviderRefused as exc: negatives.append((label,str(exc)));return
    except Exception as exc: raise AssertionError(f"{label} unexpected {type(exc).__name__}: {exc}") from exc
    raise AssertionError("accepted "+label)
def bad(label,f):
    m=base_map();f(m);reject(label,lambda:evaluate(m))

good("exact attempt 2, old attempt 1 artifact ignored")
m=base_map();bothjob(m,lambda j:j.pop("run_attempt"));good("documented missing job attempt, strict chronology plus exact endpoint")
m=base_map();bothjob(m,lambda j:j["steps"][3].update(started_at="2026-12-27T14:00:17.000+01:00",completed_at="2026-12-27T14:00:21.000+01:00"));good("documented timezone offset step timestamps")
m=base_map();p=replace(P,event="workflow_dispatch",pr_number=None,pr_base_sha=None);m[RUN].update(event="workflow_dispatch",pull_requests=[]);good("manual run policy; checkout still externally required",m,p)
m=base_map()
# More than one page: 100 distinct other roles, exact chosen role page 2.
jobs(m).update(total_count=101,jobs=[{"id":90000+i,"name":f"other{i}"} for i in range(100)])
m[JOBS+"?per_page=100&page=2"]={"total_count":101,"jobs":[m[JOB]]}
arts(m).update(total_count=101,artifacts=[{"id":80000+i,"name":f"other{i}"} for i in range(100)])
m[ARTIFACTS+"?per_page=100&page=2"]={"total_count":101,"artifacts":[m[ARTIFACT]]}
good("paginated attempt and artifact inventory, selected on page 2",m)

controls=[
("repository numeric mismatch",lambda m:m[PREFIX].update(id=1)),
("workflow numeric mismatch",lambda m:m[WORKFLOW].update(id=1)),
("workflow path mismatch",lambda m:m[WORKFLOW].update(path=".github/workflows/other.yml")),
("workflow inactive",lambda m:m[WORKFLOW].update(state="disabled_manually")),
("wrong run ID",lambda m:m[RUN].update(id=1)),
("wrong run attempt",lambda m:m[RUN].update(run_attempt=1)),
("wrong run workflow ID",lambda m:m[RUN].update(workflow_id=1)),
("wrong run path",lambda m:m[RUN].update(path=".github/workflows/other.yml")),
("wrong event",lambda m:m[RUN].update(event="push")),
("wrong submitted head",lambda m:m[RUN].update(head_sha=S("d"))),
("wrong head branch",lambda m:m[RUN].update(head_branch="main")),
("failed origin attempt",lambda m:m[RUN].update(conclusion="failure")),
("still running origin",lambda m:m[RUN].update(status="in_progress")),
("fork head repository",lambda m:m[RUN].update(head_repository={"id":1,"full_name":"other/architecture"})),
("wrong PR",lambda m:m[RUN]["pull_requests"][0].update(number=1905)),
("wrong PR base",lambda m:m[RUN]["pull_requests"][0]["base"].update(sha=S("d"))),
("wrong PR head",lambda m:m[RUN]["pull_requests"][0]["head"].update(sha=S("d"))),
("fork PR head",lambda m:m[RUN]["pull_requests"][0]["head"]["repo"].update(id=1)),
("missing PR",lambda m:m[RUN].update(pull_requests=[])),
("future origin",lambda m:m[RUN].update(updated_at="2026-12-28T00:00:00Z")),
("invalid calendar timestamp",lambda m:m[RUN].update(run_started_at="2026-02-30T00:00:00Z")),
("job missing from exact attempt",lambda m:jobs(m).update(total_count=0,jobs=[])),
("job wrong numeric ID",lambda m:bothjob(m,lambda j:j.update(id=20002))),
("job wrong run",lambda m:bothjob(m,lambda j:j.update(run_id=9))),
("job wrong head",lambda m:bothjob(m,lambda j:j.update(head_sha=S("d")))),
("job wrong branch",lambda m:bothjob(m,lambda j:j.update(head_branch="other"))),
("job failed",lambda m:bothjob(m,lambda j:j.update(conclusion="failure"))),
("job previous attempt",lambda m:bothjob(m,lambda j:j.update(run_attempt=1))),
("job began before attempt",lambda m:bothjob(m,lambda j:j.update(started_at=T(1)))),
("missing job attempt same tick",lambda m:bothjob(m,lambda j:(j.pop("run_attempt"),j.update(started_at=T(2))))),
("job complete after run update",lambda m:bothjob(m,lambda j:j.update(completed_at=T(31)))),
("step missing",lambda m:bothjob(m,lambda j:j["steps"].pop(2))),
("step duplicated",lambda m:bothjob(m,lambda j:j["steps"].insert(2,j["steps"][2]))),
("step reordered",lambda m:bothjob(m,lambda j:j["steps"].reverse())),
("step skipped",lambda m:bothjob(m,lambda j:j["steps"][2].update(conclusion="skipped"))),
("step number repeated",lambda m:bothjob(m,lambda j:j["steps"][2].update(number=2))),
("overlapping step",lambda m:bothjob(m,lambda j:j["steps"][3].update(started_at=T(15)))),
("step after job",lambda m:bothjob(m,lambda j:j["steps"][-1].update(completed_at=T(25)))),
("numeric job detail differs",lambda m:m.update({JOB:{**m[JOB],"name":"forged"}})),
("duplicate job ID listing",lambda m:jobs(m).update(total_count=2,jobs=[m[JOB],m[JOB]])),
("duplicate expected job name",lambda m:jobs(m).update(total_count=2,jobs=[m[JOB],{**m[JOB],"id":20002}])),
("artifact missing role name",lambda m:arts(m).update(total_count=1,artifacts=[OLD_ARTIFACT])),
("artifact duplicate role name different ID",lambda m:arts(m).update(total_count=3,artifacts=[m[ARTIFACT],OLD_ARTIFACT,{**m[ARTIFACT],"id":30002}])),
("artifact duplicate ID listing",lambda m:arts(m).update(total_count=2,artifacts=[m[ARTIFACT],m[ARTIFACT]])),
("artifact wrong ID",lambda m:bothartifact(m,lambda a:a.update(id=30002))),
("artifact wrong digest",lambda m:bothartifact(m,lambda a:a.update(digest="sha256:"+D("f")))),
("artifact wrong size",lambda m:bothartifact(m,lambda a:a.update(size_in_bytes=611))),
("artifact expired",lambda m:bothartifact(m,lambda a:a.update(expired=True))),
("artifact expiry elapsed",lambda m:bothartifact(m,lambda a:a.update(expires_at=T(59)))),
("artifact wrong run",lambda m:bothartifact(m,lambda a:a["workflow_run"].update(id=8))),
("artifact wrong repository",lambda m:bothartifact(m,lambda a:a["workflow_run"].update(repository_id=8))),
("artifact wrong head repository",lambda m:bothartifact(m,lambda a:a["workflow_run"].update(head_repository_id=8))),
("artifact wrong head",lambda m:bothartifact(m,lambda a:a["workflow_run"].update(head_sha=S("f")))),
("artifact wrong branch",lambda m:bothartifact(m,lambda a:a["workflow_run"].update(head_branch="other"))),
("artifact before upload",lambda m:bothartifact(m,lambda a:a.update(created_at=T(16)))),
("artifact after upload",lambda m:bothartifact(m,lambda a:a.update(created_at=T(22),updated_at=T(23)))),
("artifact future timestamp",lambda m:bothartifact(m,lambda a:a.update(updated_at="2026-12-28T00:00:00Z"))),
("numeric artifact detail differs",lambda m:m.update({ARTIFACT:{**m[ARTIFACT],"digest":"sha256:"+D("f")}})),
("short pagination",lambda m:jobs(m).update(total_count=101)),
("oversized pagination count",lambda m:jobs(m).update(total_count=2001)),
]
for label,fun in controls: bad(label,fun)
m=base_map();jobs(m).update(total_count=101,jobs=[{"id":90000+i,"name":f"other{i}"} for i in range(100)])
m[JOBS+"?per_page=100&page=2"]={"total_count":102,"jobs":[m[JOB]]}
reject("pagination count drift",lambda:evaluate(m))
m=base_map();jobs(m).update(total_count=101,jobs=[{"id":90000+i,"name":f"other{i}"} for i in range(100)])
m[JOBS+"?per_page=100&page=2"]={"total_count":101,"jobs":[{"id":90000,"name":"duplicate"}]}
reject("pagination duplicate ID",lambda:evaluate(m))
reject("attempt changes on reread",lambda:evaluate(drift=lambda path,n,v:v.update(conclusion="failure") if path==RUN and n==2 else None))
reject("job changes on reread",lambda:evaluate(drift=lambda path,n,v:v.update(conclusion="failure") if path==JOB and n==2 else None))
reject("artifact changes on reread",lambda:evaluate(drift=lambda path,n,v:v.update(expired=True) if path==ARTIFACT and n==2 else None))
reject("new same-name artifact on second listing",lambda:evaluate(drift=lambda path,n,v:v.update(total_count=3,artifacts=[*v["artifacts"],{**v["artifacts"][0],"id":30003}]) if path==ARTIFACTS+"?per_page=100&page=1" and n==2 else None))
reject("wrong external upload digest",lambda:evaluate(u=replace(U,sha256=D("f"))))
reject("wrong external upload size",lambda:evaluate(u=replace(U,size=611)))
reject("missing exact step contract",lambda:evaluate(p=replace(P,step_names=("Execute exact proof","Upload receipt"))))
reject("path traversal repository policy",lambda:evaluate(p=replace(P,repository="adamnoden/..")))
reject("invalid token before actual HTTP",lambda:_GithubReadAPI("bad"))
reject("duplicate provider JSON key",lambda:strict_json(b'{"id":1,"id":2}'))
reject("nonfinite provider JSON",lambda:strict_json(b'{"id":NaN}'))
reject("malformed UTF8 provider JSON",lambda:strict_json(b'{"id":"\xff"}'))
# Exercise actual reader's HTTP boundary against a native mocked urllib opener;
# no real network or credentials. Fake token never serialized in result.
from unittest.mock import patch
from email.message import Message
HOST="https://api.github.com"
class Reply:
    def __init__(self,body=b'{"id":1}',url=HOST+PREFIX,status=200,ctype="application/json"):
        self.body=body;self.pos=0;self.url=url;self.status=status;self.headers=Message();self.headers["Content-Type"]=ctype
    def geturl(self):return self.url
    def read1(self,n):
        chunk=self.body[self.pos:self.pos+n];self.pos+=len(chunk);return chunk
    def __enter__(self):return self
    def __exit__(self,*args):return False
class Opener:
    def __init__(self,response):self.response=response;self.calls=[]
    def open(self,req,timeout):
        self.calls.append((req.get_full_url(),req.get_method(),timeout))
        if req.get_method()!="GET" or not req.get_full_url().startswith(HOST+"/repos/"):raise AssertionError("unsafe transport")
        if not req.has_header("Authorization"):raise AssertionError("missing authentication header")
        return self.response
def transport(response,call=lambda a:a.get(PREFIX)):
    opener=Opener(response)
    with patch("urllib.request.build_opener",return_value=opener):
        client=_GithubReadAPI("t"*32)
        return call(client)
got=transport(Reply())
if got!={"id":1}:raise AssertionError("native HTTP boundary parse")
positives.append({"name":"native mocked HTTPS GET + strict JSON","attemptProof":"TRANSPORT_CONTROL_ONLY","calls":[PREFIX]})
reject("redirect handler directly refuses",lambda:NoRedirect().redirect_request(None,None,302,None,None,"https://example.invalid/"))
reject("response URL different",lambda:transport(Reply(url="https://example.invalid/")))
reject("unexpected content type",lambda:transport(Reply(ctype="text/html")))
reject("unexpected HTTP status",lambda:transport(Reply(status=302)))
reject("excessive response body",lambda:transport(Reply(body=b"x"*(MAX_BODY+1))))
reject("invalid API path before network",lambda:transport(Reply(),lambda a:a.get("/repos/adamnoden/architecture/../secret")))
reject("arbitrary host path before network",lambda:transport(Reply(),lambda a:a.get("https://example.invalid/")))
reject("expired transport deadline",lambda:transport(Reply(),lambda a:(setattr(a,"_GithubReadAPI__deadline",clock.monotonic()-1),a.get(PREFIX))))
print(json.dumps({"runtime":sys.version,"positives":positives,"negatives":negatives},ensure_ascii=True))

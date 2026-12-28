"""Harmless in-memory ZIP32 fixture controls; no extraction, filesystem or network."""
import io
import json
import sys
import warnings
import zipfile
from strict_zip import *

def expected_for(files):
    return {n:ExpectedMember(len(v),s256(v),v) for n,v in files.items()}

def accept(raw, expected, **kwargs):
    return verify_zip_bytes(raw, len(raw), s256(raw), expected, **kwargs)

class Unseekable(io.BytesIO):
    def seekable(self): return False
    def seek(self,*args): raise OSError("no seek")
    def tell(self): raise OSError("no tell")

def archive(files, method=zipfile.ZIP_DEFLATED, descriptor=False, extra=b"", comment=b"", archive_comment=b"", mode=stat.S_IFREG|0o644, made=3, force_zip64=False):
    buf=Unseekable() if descriptor else io.BytesIO()
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        with zipfile.ZipFile(buf,"w",compression=method,allowZip64=True) as z:
            z.comment=archive_comment
            for name,value in files:
                i=zipfile.ZipInfo(name,date_time=(2026,12,27,12,0,0))
                i.create_system=made
                i.external_attr=mode<<16
                i.compress_type=method
                i.extra=extra
                i.comment=comment
                if force_zip64:
                    with z.open(i,"w",force_zip64=True) as f:
                        f.write(value)
                else: z.writestr(i,value)
    return buf.getvalue()

def mutate(raw, at, fmt, value):
    n=bytearray(raw)
    struct.pack_into(fmt,n,at,value)
    return bytes(n)

def offsets(raw):
    e=len(raw)-EOCD.size
    c=EOCD.unpack_from(raw,e)[6]
    return e,c

def one_manual(value, compressed, *, declared_size=None, crc=None, method=8, flags=0, descriptor=False):
    # One correct raw local+central+EOCD structure; can deliberately forge the
    # deflate stream or reported uncompressed size/CRC while keeping metadata
    # consistent on both sides and recomputing full archive digest.
    name=b"receipt.json"
    needed=20 if method==8 or descriptor else 10
    usize=len(value) if declared_size is None else declared_size
    crc=binascii.crc32(value)&0xffffffff if crc is None else crc
    csize=len(compressed)
    f=flags| (8 if descriptor else 0)
    lcrc,lcsize,lusize=(0,0,0) if descriptor else (crc,csize,usize)
    local=LOCAL.pack(b"PK\x03\x04",needed,f,method,0,0,lcrc,lcsize,lusize,len(name),0)+name+compressed
    if descriptor: local+=DESCRIPTOR.pack(b"PK\x07\x08",crc,csize,usize)
    c=CENTRAL.pack(b"PK\x01\x02",(3<<8)|20,needed,f,method,0,0,crc,csize,usize,len(name),0,0,0,0,(stat.S_IFREG|0o644)<<16,0)+name
    return local+c+EOCD.pack(b"PK\x05\x06",0,0,1,1,len(c),len(local),0)

def raw_deflate(data):
    c=zlib.compressobj(level=6,wbits=-15)
    return c.compress(data)+c.flush()

positive=[]
negative=[]
def check(label, subject, contract):
    got=accept(subject,contract)
    if got!={n:r.raw for n,r in contract.items()}: raise AssertionError(label)
    positive.append(label)

def reject(label, call):
    try:
        call()
    except ZipRefused as e:
        negative.append((label,str(e)));return
    except Exception as e:
        raise AssertionError(f"{label}: unexpected {type(e).__name__}: {e}") from e
    raise AssertionError("Accepted "+label)

files={"receipt.json":b"{\"source\":\"cold\"}\n","stdout.raw":b"hello\x00world","results/bundle.raw":b""}
contract=expected_for(files)
for method in (zipfile.ZIP_STORED,zipfile.ZIP_DEFLATED):
    for des in (False,True):
        check(f"stdlib method={method} signed_descriptor={des}",archive(list(files.items()),method,des),contract)

tiny={"receipt.json":b"actual proof\x00\n"}
exp=expected_for(tiny)
valid=archive(list(tiny.items()),zipfile.ZIP_DEFLATED)
e,c=offsets(valid)
stored=archive(list(tiny.items()),zipfile.ZIP_STORED)
es,cs=offsets(stored)
with_dd=archive(list(tiny.items()),descriptor=True)
ed,cd=offsets(with_dd)
check("manual raw deflate",one_manual(tiny["receipt.json"],raw_deflate(tiny["receipt.json"])),exp)
check("manual signed data descriptor",one_manual(tiny["receipt.json"],raw_deflate(tiny["receipt.json"]),descriptor=True),exp)
check("empty deflate member",one_manual(b"",raw_deflate(b"")),expected_for({"receipt.json":b""}))

# Every structural mutation is independently rehashed as a whole, so outer
# SHA alone is not enough to pass any semantic negative.
mutations=[
 ("wrong EOCD signature",mutate(valid,e,"<L",0)),
 ("multipart disk",mutate(valid,e+4,"<H",1)),
 ("central disk",mutate(valid,e+6,"<H",1)),
 ("EOCD disk count",mutate(valid,e+8,"<H",2)),
 ("EOCD total count",mutate(valid,e+10,"<H",2)),
 ("central extent too long",mutate(valid,e+12,"<L",EOCD.unpack_from(valid,e)[5]+1)),
 ("central offset shifted",mutate(valid,e+16,"<L",c+1)),
 ("EOCD comment metadata",mutate(valid,e+20,"<H",1)),
 ("ZIP64 central sentinel",mutate(valid,e+16,"<L",0xffffffff)),
 ("central wrong signature",mutate(valid,c,"<L",0)),
 ("central wrong needed version",mutate(valid,c+6,"<H",45)),
 ("central DOS origin",mutate(valid,c+4,"<H",20)),
 ("central encryption flag",mutate(valid,c+8,"<H",1)),
 ("central unsupported flag",mutate(valid,c+8,"<H",0x40)),
 ("central unsupported method",mutate(valid,c+10,"<H",12)),
 ("central CRC mismatch",mutate(valid,c+16,"<L",0x12345678)),
 ("central compressed size",mutate(valid,c+20,"<L",1)),
 ("central uncompressed size",mutate(valid,c+24,"<L",1)),
 ("central filename length",mutate(valid,c+28,"<H",513)),
 ("central extra metadata",mutate(valid,c+30,"<H",1)),
 ("central comment metadata",mutate(valid,c+32,"<H",1)),
 ("central start disk",mutate(valid,c+34,"<H",1)),
 ("central internal attrs",mutate(valid,c+36,"<H",0xffff)),
 ("central symlink mode",mutate(valid,c+38,"<L",(stat.S_IFLNK|0o777)<<16)),
 ("central directory mode",mutate(valid,c+38,"<L",(stat.S_IFDIR|0o755)<<16)),
 ("central FIFO mode",mutate(valid,c+38,"<L",(stat.S_IFIFO|0o644)<<16)),
 ("central nonregular unspecified",mutate(valid,c+38,"<L",0)),
 ("central dangerous special mode",mutate(valid,c+38,"<L",(stat.S_IFREG|0o4644)<<16)),
 ("central DOS directory",mutate(valid,c+38,"<L",((stat.S_IFREG|0o644)<<16)|0x10)),
 ("central offset into another header",mutate(valid,c+42,"<L",1)),
 ("central ZIP64 local sentinel",mutate(valid,c+42,"<L",0xffffffff)),
 ("local wrong signature",mutate(valid,0,"<L",0)),
 ("local needed version mismatch",mutate(valid,4,"<H",10)),
 ("local flags mismatch",mutate(valid,6,"<H",0x800)),
 ("local method mismatch",mutate(valid,8,"<H",0)),
 ("local timestamp mismatch",mutate(valid,10,"<H",1)),
 ("local date mismatch",mutate(valid,12,"<H",1)),
 ("local CRC mismatch",mutate(valid,14,"<L",0x23456789)),
 ("local compressed size mismatch",mutate(valid,18,"<L",1)),
 ("local uncompressed size mismatch",mutate(valid,22,"<L",1)),
 ("local filename length mismatch",mutate(valid,26,"<H",1)),
 ("local extra",mutate(valid,28,"<H",1)),
 ("local raw pathname mismatch",mutate(valid,30,"<B",ord("R"))),
 ("central raw pathname mismatch",mutate(valid,c+CENTRAL.size,"<B",ord("R"))),
 ("descriptor missing signature",mutate(with_dd,cd-DESCRIPTOR.size,"<L",0)),
 ("descriptor CRC mismatch",mutate(with_dd,cd-DESCRIPTOR.size+4,"<L",7)),
 ("descriptor compressed size mismatch",mutate(with_dd,cd-DESCRIPTOR.size+8,"<L",7)),
 ("descriptor uncompressed size mismatch",mutate(with_dd,cd-DESCRIPTOR.size+12,"<L",7)),
 ("descriptor ambiguous local nonzero size",mutate(with_dd,18,"<L",1)),
 ("stored corrupt payload",mutate(stored,LOCAL.size+len(b"receipt.json"),"<B",0)),
 ("truncated archive",valid[:-1]),
 ("trailing archive byte",valid+b"X"),
 ("prepended archive byte",b"X"+valid),
 ("archive extra member",archive([*tiny.items(),("extra.raw",b"x")])),
 ("real extra field",archive(list(tiny.items()),extra=b"UT\x00\x00")),
 ("real member comment",archive(list(tiny.items()),comment=b"comment")),
 ("real archive comment",archive(list(tiny.items()),archive_comment=b"comment")),
 ("real ZIP64 local",archive(list(tiny.items()),force_zip64=True)),
 ("raw deflate truncated",one_manual(tiny["receipt.json"],raw_deflate(tiny["receipt.json"])[:-1])),
 ("raw deflate trailing garbage",one_manual(tiny["receipt.json"],raw_deflate(tiny["receipt.json"])+b"x")),
 ("raw deflate forged size/output bomb",one_manual(tiny["receipt.json"],raw_deflate(b"X"*4096))),
 ("raw CRC coherent forged header",one_manual(tiny["receipt.json"],raw_deflate(tiny["receipt.json"]),crc=7)),
 ("raw result changed with recomputed CRC",one_manual(b"X"*len(tiny["receipt.json"]),raw_deflate(b"X"*len(tiny["receipt.json"])))),
]
for label,data in mutations: reject(label,lambda data=data:accept(data,exp))
for name in ("../receipt.json","/receipt.json","a/../receipt.json","a\\receipt.json","a//receipt.json","./receipt.json","C:receipt.json","CON","NUL.txt","receipt.json.","receipt json","é.json"):
    raw=archive([(name,b"x")])
    reject("unsafe member "+repr(name),lambda raw=raw:accept(raw,exp))
two={"receipt.json":b"a","stdout.raw":b"b"};two_exp=expected_for(two)
dupe=archive([("receipt.json",b"a"),("receipt.json",b"b")])
reject("duplicate names",lambda:accept(dupe,two_exp))
case=archive([("receipt.json",b"a"),("Receipt.json",b"b")])
reject("case alias",lambda:accept(case,two_exp))
reject("case alias in policy",lambda:accept(case,expected_for({"receipt.json":b"a","Receipt.json":b"b"})))
prefix=archive([("a",b"a"),("a/b",b"b")])
reject("prefix alias",lambda:accept(prefix,expected_for({"a":b"a","a/b":b"b"})))
actual=archive(list(two.items()))
ee,cc=offsets(actual)
second=cc+CENTRAL.size+len(b"receipt.json")
reject("overlapping local offsets",lambda:accept(mutate(actual,second+42,"<L",0),two_exp))
reject("wrong archive SHA",lambda:verify_zip_bytes(valid,len(valid),"0"*64,exp))
reject("wrong archive size",lambda:verify_zip_bytes(valid,len(valid)+1,s256(valid),exp))
reject("nonbytes archive",lambda:verify_zip_bytes(bytearray(valid),len(valid),s256(valid),exp))
reject("raw literal contradicts hash",lambda:accept(valid,{"receipt.json":ExpectedMember(len(tiny["receipt.json"]),s256(tiny["receipt.json"]),b"X"*len(tiny["receipt.json"]))}))
reject("invalid expected bool size",lambda:accept(valid,{"receipt.json":ExpectedMember(True,"0"*64)}))
reject("member budget",lambda:accept(valid,exp,limits=Limits(member=1)))
reject("total budget",lambda:accept(actual,two_exp,limits=Limits(total=1)))
reject("archive budget",lambda:accept(valid,exp,limits=Limits(archive=1)))
reject("count budget",lambda:accept(actual,two_exp,limits=Limits(count=1)))
reject("oversized declared global budget",lambda:accept(valid,exp,limits=Limits(archive=2**40)))
# Valid-looking layout corruption with all changed outer metadata rederived.
central_record_len=CENTRAL.size+len(b"receipt.json")
first_central=actual[cc:cc+central_record_len]
second_central=actual[cc+central_record_len:ee]
reordered=actual[:cc]+second_central+first_central+actual[ee:]
reject("reordered physical central entries",lambda:accept(reordered,two_exp))
gap=valid[:c]+b"JUNK"+valid[c:e]+valid[e:]
gap=mutate(gap,e+4+16,"<L",c+4)
reject("unclaimed local gap before central",lambda:accept(gap,exp))
local_ghost=stored[:cs]
ghost=valid[:c]+local_ghost+valid[c:e]+valid[e:]
ghost=mutate(ghost,e+len(local_ghost)+16,"<L",c+len(local_ghost))
reject("unlisted complete local member",lambda:accept(ghost,exp))
unsigned=with_dd[:cd-DESCRIPTOR.size]+with_dd[cd-DESCRIPTOR.size+4:]
unsigned=mutate(unsigned,ed-4+16,"<L",cd-4)
reject("real unsigned data descriptor",lambda:accept(unsigned,exp))
null_name=mutate(mutate(valid,LOCAL.size+1,"<B",0),c+CENTRAL.size+1,"<B",0)
reject("embedded NUL both raw names",lambda:accept(null_name,exp))
coherent_encryption=mutate(mutate(valid,6,"<H",1),c+8,"<H",1)
reject("coherent encrypted flags",lambda:accept(coherent_encryption,exp))
coherent_method=mutate(mutate(valid,8,"<H",12),c+10,"<H",12)
reject("coherent unsupported compression",lambda:accept(coherent_method,exp))
print(json.dumps({"runtime":sys.version,"zlib":zlib.ZLIB_RUNTIME_VERSION,"positive":positive,"negative":negative},ensure_ascii=True))

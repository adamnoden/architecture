"""Private affected-proof ZIP verification, strict small Unix ZIP32 profile.

Not a general ZIP reader or an authentication source. Caller supplies independently
authenticated whole archive size/SHA and independently admitted exact member manifest.
No paths are extracted. Unknown ZIP features refuse and require cold proof.
"""
from dataclasses import dataclass
import binascii
import hashlib
import re
import stat
import struct
import zlib

class ZipRefused(ValueError):
    pass

def need(condition, message):
    if not condition:
        raise ZipRefused(message)

@dataclass(frozen=True)
class ExpectedMember:
    size: int
    sha256: str
    raw: bytes | None = None

@dataclass(frozen=True)
class Limits:
    archive: int = 32 * 1024 * 1024
    member: int = 16 * 1024 * 1024
    total: int = 64 * 1024 * 1024
    count: int = 128

EOCD = struct.Struct("<4s4H2LH")
CENTRAL = struct.Struct("<4s6H3L5H2L")
LOCAL = struct.Struct("<4s5H3L2H")
DESCRIPTOR = struct.Struct("<4s3L")
SAFE_COMPONENT = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,127}\Z")
SHA = re.compile(r"[0-9a-f]{64}\Z")
DEVICES = frozenset({"CON","PRN","AUX","NUL",*(f"COM{i}" for i in range(1,10)),*(f"LPT{i}" for i in range(1,10))})

def s256(raw):
    return hashlib.sha256(raw).hexdigest()

def uint(value, maximum):
    return type(value) is int and 0 <= value <= maximum

def checked_path(name):
    need(type(name) is str and 0 < len(name) <= 512 and name.isascii(), "noncanonical pathname")
    parts = name.split("/")
    need(all(SAFE_COMPONENT.fullmatch(p) and not p.endswith(".") and p.split(".")[0].upper() not in DEVICES for p in parts), "unsafe pathname component")
    return name

def names_are_unique(names):
    folded = set()
    for name in names:
        key = checked_path(name).lower()
        need(key not in folded, "duplicate or case-aliased pathname")
        folded.add(key)
    for key in folded:
        components = key.split("/")
        need(not any("/".join(components[:i]) in folded for i in range(1,len(components))), "regular member is also a directory prefix")

def exact_name(raw):
    try:
        return checked_path(raw.decode("ascii",errors="strict"))
    except UnicodeError as exc:
        raise ZipRefused("non-ASCII ZIP pathname") from exc

def unpack_at(layout, raw, at, limit):
    need(type(at) is int and 0 <= at and layout.size <= limit-at <= len(raw)-at, "truncated or out-of-bounds ZIP structure")
    return layout.unpack_from(raw, at)

@dataclass(frozen=True)
class CentralEntry:
    name: str
    name_bytes: bytes
    offset: int
    needed: int
    flags: int
    method: int
    modtime: int
    moddate: int
    crc: int
    compressed: int
    size: int

def verify_zip_bytes(raw: bytes, archive_size: int, archive_sha256: str,
                     expected: dict[str, ExpectedMember], limits: Limits = Limits()) -> dict[str, bytes]:
    """Return exact raw member bytes; never extract; verify external size and digest first."""
    need(type(limits) is Limits and all(type(v) is int and v>0 for v in (limits.archive, limits.member, limits.total, limits.count)), "invalid archive limits")
    # Hard global caps prevent even a forged policy from requesting unbounded memory.
    need(limits.archive<=32*1024*1024 and limits.member<=16*1024*1024 and limits.total<=64*1024*1024 and limits.count<=128, "unsupported archive limits")
    need(type(raw) is bytes and uint(archive_size,limits.archive) and len(raw)==archive_size and len(raw)>=EOCD.size, "wrong archive size")
    need(type(archive_sha256) is str and SHA.fullmatch(archive_sha256) and s256(raw)==archive_sha256, "wrong raw archive digest")
    need(type(expected) is dict and 0<len(expected)<=limits.count, "missing expected member contract")
    names_are_unique(expected)
    expected_total=0
    for name,m in expected.items():
        need(type(m) is ExpectedMember and uint(m.size,limits.member) and type(m.sha256) is str and SHA.fullmatch(m.sha256), "invalid expected member manifest")
        if m.raw is not None:
            need(type(m.raw) is bytes and len(m.raw)==m.size and s256(m.raw)==m.sha256, "expected literal bytes contradict manifest")
        expected_total+=m.size
        need(expected_total<=limits.total,"expected uncompressed total exceeds bound")
    # Single definitive EOCD, no comment, prefix, trailing junk, ZIP64 or spanning.
    end=len(raw)-EOCD.size
    sig,disk,cd_disk,ndisk,nall,cd_size,cd_at,comment=unpack_at(EOCD,raw,end,len(raw))
    need(sig==b"PK\x05\x06" and disk==cd_disk==0 and ndisk==nall==len(expected) and comment==0, "unsupported or inconsistent EOCD")
    need(0<cd_at<end and cd_size==end-cd_at and cd_at!=0xffffffff and cd_size!=0xffffffff, "invalid central directory extent")
    entries=[]
    pos=cd_at
    declared_total=0
    for _ in range(nall):
        hdr=unpack_at(CENTRAL,raw,pos,end)
        sig,made,needed,flags,method,mt,md,crc,csize,usize,nlen,xlen,clen,startdisk,internal,external,local_at=hdr
        need(sig==b"PK\x01\x02", "invalid central entry signature")
        need(made>>8==3 and 10<=needed<=20 and (method!=8 or needed==20), "unsupported ZIP version or creator")
        need(flags & ~0x0808 ==0 and method in (0,8), "encrypted, unsupported flags or compression")
        need(xlen==clen==0 and startdisk==0 and internal in (0,1), "unsupported central extra/comment/disk/internal metadata")
        mode=external>>16
        need(stat.S_IFMT(mode)==stat.S_IFREG and mode & 0o7000==0 and external & 0xffff & ~0x21==0, "nonregular, symlink or unsupported external metadata")
        need(0<nlen<=512 and pos+CENTRAL.size+nlen<=end, "truncated central pathname")
        name_bytes=raw[pos+CENTRAL.size:pos+CENTRAL.size+nlen]
        name=exact_name(name_bytes)
        need(name in expected, "unexpected member")
        need(csize!=0xffffffff and usize!=0xffffffff and local_at!=0xffffffff and csize<=limits.archive and usize==expected[name].size, "central size or offset unsupported")
        need(method!=0 or csize==usize, "stored size inconsistency")
        declared_total+=usize
        need(declared_total<=limits.total,"central decompression budget exceeded")
        entries.append(CentralEntry(name,name_bytes,local_at,needed,flags,method,mt,md,crc,csize,usize))
        pos+=CENTRAL.size+nlen
    need(pos==end and declared_total==expected_total,"central directory length or total mismatch")
    names_are_unique([e.name for e in entries])
    need({e.name for e in entries}==set(expected),"incomplete member inventory")
    # Require one contiguous local stream in central order, with every byte
    # accounted for. This rejects overlapping offsets, aliases, hidden locals,
    # gaps and unparsed optional structures (including ZIP64).
    pos=0
    result={}
    for e in entries:
        need(e.offset==pos,"overlapping, reordered or discontinuous local header")
        sig,needed,flags,method,mt,md,crc,csize,usize,nlen,xlen=unpack_at(LOCAL,raw,pos,cd_at)
        need(sig==b"PK\x03\x04" and (needed,flags,method,mt,md)==(e.needed,e.flags,e.method,e.modtime,e.moddate), "local/central header mismatch")
        need(xlen==0 and nlen==len(e.name_bytes) and pos+LOCAL.size+nlen<=cd_at,"unsupported local extra or truncated pathname")
        start=pos+LOCAL.size+nlen
        need(raw[pos+LOCAL.size:start]==e.name_bytes,"local/central pathname mismatch")
        descriptor=bool(flags&8)
        if descriptor:
            need((crc,csize,usize)==(0,0,0),"ambiguous local descriptor fields")
        else:
            need((crc,csize,usize)==(e.crc,e.compressed,e.size),"local/central CRC or size mismatch")
        finish=start+e.compressed
        need(finish<=cd_at,"compressed member overruns local extent")
        compressed=raw[start:finish]
        if descriptor:
            dsig,dcrc,dcsize,dusize=unpack_at(DESCRIPTOR,raw,finish,cd_at)
            need(dsig==b"PK\x07\x08" and (dcrc,dcsize,dusize)==(e.crc,e.compressed,e.size),"unsupported or inconsistent signed data descriptor")
            pos=finish+DESCRIPTOR.size
        else:
            pos=finish
        if e.method==0:
            value=compressed
        else:
            try:
                stream=zlib.decompressobj(-15)
                value=stream.decompress(compressed,e.size+1)
            except zlib.error as exc:
                raise ZipRefused("invalid raw deflate stream") from exc
            need(len(value)==e.size and stream.eof and not stream.unconsumed_tail and not stream.unused_data, "deflate budget, trailing data or incomplete stream")
        need(len(value)==e.size and binascii.crc32(value)&0xffffffff==e.crc,"recomputed raw size or CRC mismatch")
        m=expected[e.name]
        need(s256(value)==m.sha256 and (m.raw is None or value==m.raw),"raw member digest or literal bytes differ")
        result[e.name]=value
    need(pos==cd_at,"unaccounted local bytes")
    return result

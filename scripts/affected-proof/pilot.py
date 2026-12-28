"""Two full cold checks and two independent, read-only projected comparisons."""
import effects
import hashlib
import io
import json
import os
from pathlib import Path
import platform
import re
import shutil
import subprocess
import sys
import sysconfig
import tarfile
import tempfile
import time

HERE = Path(__file__).resolve().parent
INPUTS = json.loads((HERE / "inputs.json").read_bytes())
COMMANDS = {
    "identity": ["node", "--import", "tsx", "--test", "--test-reporter=tap", "compiler/core/identity.test.ts"],
    "outward": ["python3", "-B", "project/str/studies/current-house-outward-arches.py", "--check"],
}
ENV = dict(PATH="/bin", HOME="/tmp", LANG="C.UTF-8", TZ="UTC", OPENBLAS_NUM_THREADS="1", OMP_NUM_THREADS="1")
PROJECTION_ENV = {"identity": ENV, "outward": dict(ENV, PYTHONHOME="/")}
OUTWARD = "f6879129d8183bbcd9fb720961a3c02b96800f18e74ef493a035730073b81421"


def need(ok, why):
    if not ok:
        raise ValueError(why)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def output(*args):
    return subprocess.check_output(args, timeout=60).decode().strip()


def git(*args):
    return output("git", *args)


def check_stdout(role, raw):
    if role == "identity":
        normalized, count = re.subn(rb"(?m)^(  duration_ms: |# duration_ms )[0-9]+(?:\.[0-9]+)?$",
                                    rb"\g<1>TIME", raw)
        need(count == 5 and normalized == (HERE / "identity.tap").read_bytes(), "identity TAP mismatch")
    else:
        need(role == "outward" and sha(raw) == OUTWARD, "outward raw stdout mismatch")


def snapshot(role):
    inventory = {}
    for name, digest in INPUTS[role].items():
        path = Path(name)
        need(path.is_file() and not path.is_symlink(), name)
        mode = path.stat().st_mode & 0o777
        data = path.read_bytes()
        need(sha(data) == digest and mode in (0o644, 0o755), name)
        if not name.startswith("node_modules/"):
            need(mode == 0o644 and path.resolve() == Path.cwd() / path and
                 git("ls-tree", "HEAD", "--", name) == "100644 blob " + git("hash-object", name) + "\t" + name,
                 "untracked or modified input " + name)
        inventory[name] = [digest, mode]
    return inventory


def runtime(role):
    # Package only the selected runtime, its linked libraries and (for Python)
    # the standard library. Never mount the host checkout or the Docker socket.
    exe = COMMANDS[role][0]
    binary = Path(shutil.which(exe)).resolve()
    files = {"bin/" + exe: binary}
    if role == "outward":
        lib = Path(sysconfig.get_path("stdlib"))
        for f in lib.rglob("*"):
            relative = f.relative_to(lib)
            if "tkinter" in relative.parts or f.name.startswith("_tkinter."):
                continue  # No GUI toolkit in the numerical runtime.
            if set(relative.parts) & {"site-packages", "__pycache__", "test", "tests"}:
                continue
            if f.is_file() and f.suffix in {".py", ".so"}:
                files["lib/" + lib.name + "/" + str(relative)] = f
    linked = [binary] + [f for f in files.values() if f.suffix == ".so"]
    for i in range(0, len(linked), 40):
        result = output("ldd", *linked[i:i+40])
        need("not found" not in result, "unresolved shared library")
        for source in re.findall(r"\s(/[^\s]+) \(0x", result):
            files[os.path.normpath(source).lstrip("/")] = Path(source)
            if Path(source).name.startswith("libpython"):
                files["lib/" + Path(source).name] = Path(source)
    return files


def runtime_manifest(role):
    return {name: [sha(path.read_bytes()), 0o755 if os.access(path, os.X_OK) else 0o644]
            for name, path in runtime(role).items()}


def image(role, inventory, archive):
    files = runtime(role)
    files.update({"src/" + k: Path(k) for k in inventory})
    manifest = {}
    with tarfile.open(fileobj=archive, mode="w") as tar:
        for name, path in sorted(files.items()):
            data = path.read_bytes()
            info = tarfile.TarInfo(name)
            info.mode = 0o755 if os.access(path, os.X_OK) else 0o644
            info.size = len(data)
            manifest[name] = [sha(data), info.mode]
            if name.startswith("src/"):
                need(manifest[name] == inventory[name[4:]], "projection drift")
            tar.addfile(info, io.BytesIO(data))
    return manifest


def timed(command, **kwargs):
    start = time.monotonic()
    try:
        run = subprocess.run(command, stdin=subprocess.DEVNULL, capture_output=True, timeout=900, **kwargs)
    except (subprocess.TimeoutExpired, OSError):
        raise ValueError("cold command launch or timeout failure") from None
    elapsed = time.monotonic() - start
    need(run.returncode == 0 and not run.stderr, f"cold exit {run.returncode}: stderr bytes={len(run.stderr)}")
    try:
        stdout = run.stdout.decode()
    except UnicodeError:
        raise ValueError("cold command output is not UTF8") from None
    return dict(stdout=stdout, stderr="", exit=0, seconds=elapsed)


def projected(role, inventory):
    with tempfile.TemporaryFile() as archive:
        manifest = image(role, inventory, archive)
        archive.seek(0)
        image_id = subprocess.check_output(["docker", "import", "-"], stdin=archive, timeout=120).decode().strip()
    need(re.fullmatch("sha256:[a-f0-9]{64}", image_id), "unexpected image ID")
    try:
        args = ["docker", "create", "--network=none", "--read-only", "--cap-drop=ALL",
                "--security-opt=no-new-privileges", "--user=65534:65534", "--pids-limit=128",
                "--tmpfs=/tmp:rw,noexec,nosuid,nodev,size=64m,mode=1777", "--workdir=/src"]
        for k, v in PROJECTION_ENV[role].items():
            args.extend(["--env", k + "=" + v])
        # Client-side proxy defaults can otherwise enter a networkless container.
        with tempfile.TemporaryDirectory() as config:
            cid = output("docker", "--config", config, *args[1:], image_id, *COMMANDS[role])
        need(re.fullmatch("[a-f0-9]{64}", cid), "unexpected container ID")
        try:
            initial = json.loads(output("docker", "inspect", cid))[0]
            need(sorted(initial["Config"]["Env"]) == sorted(k + "=" + v for k, v in PROJECTION_ENV[role].items()),
                 "unexpected environment")
            need(initial["HostConfig"]["ReadonlyRootfs"] and initial["HostConfig"]["NetworkMode"] == "none"
                 and not initial["HostConfig"]["Binds"] and initial["Image"] == image_id, "isolation")
            result = timed(["docker", "start", "-a", cid])
            status = json.loads(output("docker", "inspect", cid))[0]
            need(status["State"]["ExitCode"] == 0 and not status["State"]["OOMKilled"]
                 and status["HostConfig"]["ReadonlyRootfs"] and status["HostConfig"]["NetworkMode"] == "none"
                 and not status["HostConfig"]["Binds"] and status["Image"] == image_id, "container failed")
            return dict(**result, image=image_id, files=manifest, environment=PROJECTION_ENV[role])
        finally:
            output("docker", "rm", "-f", cid)
    finally:
        output("docker", "image", "rm", image_id)


def compare(role):
    before = snapshot(role)
    original = runtime_manifest(role)
    exe = COMMANDS[role][0]
    binary = Path(shutil.which(exe)).resolve()
    with tempfile.TemporaryDirectory() as tmp:
        env = dict(ENV, PATH=str(binary.parent) + ":/usr/bin:/bin", HOME=tmp, TMPDIR=tmp)
        if role == "outward":
            env["LD_LIBRARY_PATH"] = str(binary.parent.parent / "lib")
        (ordinary, trace), observed = effects.measure(
            Path.cwd(), Path(tmp), before, lambda: effects.ordinary(timed, COMMANDS[role], env))
        observed["trace"] = trace
        check_stdout(role, ordinary["stdout"].encode())
        ordinary["scratchSummary"] = effects.scratch_summary(observed)
    start = time.monotonic()
    isolated = projected(role, before)
    projected_elapsed = time.monotonic() - start
    check_stdout(role, isolated["stdout"].encode())
    packaged = {k: v for k, v in isolated["files"].items() if not k.startswith("src/")}
    need(original == packaged == runtime_manifest(role), "runtime drift")
    need(snapshot(role) == before, "input drift")
    return dict(argv=COMMANDS[role], version=output(exe, "--version"), inputs=before,
                ordinary=ordinary, projected=isolated, observation=observed,
                projectionSeconds=projected_elapsed)


def baseline_hash(inventory):
    return sha(json.dumps(inventory, sort_keys=True, separators=(",", ":")).encode())


if __name__ == "__main__":
    from attest import context, check_report
    before = context()
    if sys.argv[1] == "--baseline":
        inventory = {role: {"inputs": snapshot(role), "runtime": runtime_manifest(role),
                            "version": output(cmd[0], "--version")} for role, cmd in COMMANDS.items()}
        with open(os.environ["GITHUB_OUTPUT"], "a") as file:
            print("baseline=" + baseline_hash(inventory), file=file)
        sys.exit(0)
    reports = {role: compare(role) for role in COMMANDS}
    need(before == context(), "checkout changed")
    receipt = dict(schema="affected-proof-cold-shadow/2", decision="FULL_COLD", reuseAuthorized=False,
                   source=before, kernel=platform.release(), machine=platform.machine(), roles=reports)
    receipt["baseline"] = os.environ["EXPECTED_BASELINE"]
    raw = (json.dumps(receipt, sort_keys=True, separators=(",", ":")) + "\n").encode()
    check_report(raw, before)
    with Path(sys.argv[1]).open("xb") as file:
        file.write(raw)
    with open(os.environ["GITHUB_OUTPUT"], "a") as file:
        print(f"member={sha(raw)}-{len(raw)}", file=file)

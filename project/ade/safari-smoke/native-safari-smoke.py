"""One native macOS browser smoke against the exact #1698 review ZIP.

No browser preferences are changed, no service is exposed beyond loopback, and
no attempt is made to enable remote automation on a restricted runner.
"""
import hashlib
import json
import os
import platform
import socket
import subprocess
import sys
import tempfile
import threading
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from zipfile import ZipFile

ZIP_SHA = "28e33cc03d5475f2478c24c6bab34ca6f6b99760e7412e5a6b526b07e80bb4e4"
FILES = {
    "architecture/door.html": "4153281462e007cecde845a5464d979740abc306846da0f00ffc3c45063ca124",
    "architecture/assets/ade-door/door-Dhik-WQg.css": "58690d9b5fb89ce0d7ad92486002f2d0ec9757a0957a7c2734329addac4f3534",
    "architecture/assets/ade-door/door-_9ymQH03.js": "66d98dbe3fc868e4365ea9ed879a6279e817273a649edce440bebb31654846dd",
    "architecture/assets/ade-door/plan-worker-CDJayAmM.js": "6029576d78f3d916cddac8f274c4feb5780649ebae27204d6145a184cf92704c",
}
ZIP = Path(__file__).with_name("family-bath-pages-review.zip")
ELEMENT = "element-6066-11e4-a52e-4f735466cecf"
CHECKPOINT = """try {return {value:localStorage.getItem('ovid-family-bath-door-session/1')}} catch(e) {return {unreadable:e.name}}"""

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

def output(*args):
    result = subprocess.run(args, capture_output=True, text=True, timeout=6, check=False)
    return {"status": result.returncode, "text": (result.stdout + result.stderr).strip()}

def wait_for(test, label, timeout=12):
    end = time.monotonic() + timeout
    while time.monotonic() < end:
        result = test()
        if result:
            return result
        time.sleep(0.25)
    raise RuntimeError("Timed out: " + label)

def verify_archive(root):
    require(hashlib.sha256(ZIP.read_bytes()).hexdigest() == ZIP_SHA, "Review ZIP SHA-256 mismatch")
    with ZipFile(ZIP) as archive:
        entries = [entry.filename for entry in archive.infolist() if not entry.is_dir()]
        require(len(entries) == len(FILES) and set(entries) == set(FILES), "Review ZIP inventory mismatch")
        for path, expected in FILES.items():
            content = archive.read(path)
            require(hashlib.sha256(content).hexdigest() == expected, "Review file hash mismatch: " + path)
            dest = root / path
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_bytes(content)

class StaticFiles(SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path.removeprefix("/") not in FILES:
            self.send_error(404)
            return
        super().do_GET()

    def log_message(self, *_args):
        pass

def main(report_path):
    report = {
        "result": "blocked", "stage": "runner", "commit": os.getenv("GITHUB_SHA"),
        "runnerOS": os.getenv("RUNNER_OS"), "runnerArch": os.getenv("RUNNER_ARCH"),
        "source": "#1698 aa1695390d8abb10fda6fe1a3453118c333d2b53; artifact 16066214005",
        "expectedArtifactZipSha256": ZIP_SHA, "artifactVerifiedOnMac": False,
        "nativeSessionAttempts": 0, "notProved": ["physical iPhone", "VoiceOver", "native download UI", "launch acceptance"],
    }
    driver = server = session = None
    try:
        require(sys.platform == "darwin" and report["runnerArch"] == "X64" and platform.machine() == "x86_64", "Not the authorised native Intel macOS runner")
        report["actualMachine"] = platform.machine()
        report["macOS"] = output("/usr/bin/sw_vers")
        report["safaridriver"] = output("/usr/bin/safaridriver", "--version")
        report["safariBundleVersion"] = output("/usr/libexec/PlistBuddy", "-c",
            "Print CFBundleShortVersionString", "/Applications/Safari.app/Contents/Info.plist")
        report["stage"] = "native-safaridriver-startup"
        with socket.socket() as port_socket:
            port_socket.bind(("127.0.0.1", 0))
            port = port_socket.getsockname()[1]
        driver_log = tempfile.TemporaryFile()
        driver = subprocess.Popen(["/usr/bin/safaridriver", "--port", str(port)],
                                  stdout=driver_log, stderr=subprocess.STDOUT)
        endpoint = f"http://127.0.0.1:{port}"

        def w3c(path, method="GET", data=None, timeout=30):
            req = Request(endpoint + path, method=method,
                          headers={"Content-Type": "application/json"},
                          data=None if data is None else json.dumps(data).encode())
            try:
                with urlopen(req, timeout=timeout) as response:
                    return json.load(response).get("value")
            except HTTPError as error:
                detail = error.read().decode(errors="replace")
                raise RuntimeError(f"{method} {path}: HTTP {error.code} {detail}") from error

        def status():
            if driver.poll() is not None:
                driver_log.seek(0)
                raise RuntimeError(f"SafariDriver exited {driver.returncode}: " +
                                   driver_log.read(3000).decode(errors="replace"))
            try:
                return isinstance(w3c("/status", timeout=1), dict)
            except (URLError, TimeoutError):
                return False

        wait_for(status, "SafariDriver /status", timeout=12)
        report["stage"] = "native-new-session"
        report["nativeSessionAttempts"] = 1
        started = w3c("/session", "POST", {"capabilities": {"alwaysMatch": {"browserName": "safari"}}}, timeout=40)
        require(isinstance(started, dict) and started.get("sessionId"), "Native New Session did not return a session ID")
        session = started["sessionId"]
        caps = started.get("capabilities", {})
        require(caps.get("browserName") == "Safari" or caps.get("browserName") == "safari", "Session did not identify native Safari")
        report["nativeSession"] = {key: caps.get(key) for key in ("browserName", "browserVersion", "platformName")}
        report["result"] = "failed"
        report["stage"] = "exact-artifact"
        with tempfile.TemporaryDirectory(prefix="family-bath-safari-") as directory:
            verify_archive(Path(directory))
            report["artifactVerifiedOnMac"] = True
            report["artifactFiles"] = FILES
            server = ThreadingHTTPServer(("127.0.0.1", 0), partial(StaticFiles, directory=directory))
            threading.Thread(target=server.serve_forever, daemon=True).start()
            origin = f"http://127.0.0.1:{server.server_port}"
            report["stage"] = "loopback-door-workflow"
            prefix = f"/session/{session}"

            def js(script):
                return w3c(prefix + "/execute/sync", "POST", {"script": script, "args": []})

            def element(selector):
                return w3c(prefix + "/element", "POST", {"using": "css selector", "value": selector})[ELEMENT]

            def click(selector):
                w3c(prefix + f"/element/{element(selector)}/click", "POST", {})

            def position(centre):
                field = element("#door-centre")
                w3c(prefix + f"/element/{field}/clear", "POST", {})
                w3c(prefix + f"/element/{field}/value", "POST", {"text": str(centre), "value": list(str(centre))})
                click("#review")

            def ready(centre):
                wait_for(lambda: js(f"return !!document.querySelector('#plan svg') && document.querySelector('#saved-position')?.textContent.includes('{centre} mm')"), f"kept {centre} plan")

            w3c(prefix + "/url", "POST", {"url": origin + "/architecture/door.html"})
            ready(5900)
            require(js("return document.querySelector('#section-title').textContent") == "Section unavailable", "Candidate section hold missing")
            original = js(CHECKPOINT)
            click("#edit-position")
            position(3000)
            wait_for(lambda: js("return document.querySelector('#error').textContent.includes('geometry-invalid')"), "host-end rejection")
            require(js(CHECKPOINT) == original, "Reject changed checkpoint")
            require(js("return document.querySelector('#review-panel').hidden"), "Reject left an actionable proposal")
            position(5700)
            wait_for(lambda: js("return !document.querySelector('#review-panel').hidden"), "reviewed 5700 mm")
            receipt = json.loads(js("return document.querySelector('#receipt').textContent"))
            require(receipt["transaction"]["operations"][0]["centreMm"] == 5700 and
                    receipt["checks"]["candidateSection"] == "held", "Review receipt mismatch")
            require(js(CHECKPOINT) == original, "Review changed checkpoint before Keep")
            report["checks"] = ["section hold visible", "3000 rejected, original checkpoint retained", "5700 reviewed with current receipt"]
            if not js("return document.querySelector('#commit').disabled"):
                click("#commit")
                ready(5700)
                kept = js(CHECKPOINT)
                require(kept != original and json.loads(kept["value"])["cursor"] == 1, "Keep did not create one local edit")
                w3c(prefix + "/refresh", "POST", {})
                ready(5700)
                require(js(CHECKPOINT) == kept, "Refresh did not restore exact checkpoint")
                report["checks"].append("native Safari local Keep and reload retained the one 5700 edit")
            else:
                require("Saving is unavailable" in js("return document.querySelector('#save-availability').textContent"), "Save hold not explained")
                # Observe only the app's proposal file generator, not platform Downloads.
                js("""HTMLAnchorElement.prototype.click=function(){
                  window.smokeProposalName=this.download;
                  fetch(this.href).then(r=>r.json()).then(value=>window.smokeProposal=value)
                }""")
                click("#export-proposal")
                proposal = wait_for(lambda: js("return window.smokeProposal || null"), "proposal blob")
                door = next(x for x in proposal["design"]["storeys"]["FIRST"]["openings"]
                            if x["id"] == "FIRST/family-bath-door")
                require(js("return window.smokeProposalName") == "ovid-family-bath-door-proposal.json" and
                        proposal["schema"] == "current-design-draft/1" and door["centreMm"] == 5700,
                        "Detached proposal data mismatch")
                require(js(CHECKPOINT) == original, "Proposal download intent changed checkpoint")
                report["checks"].append("known no-save hold and detached 5700 JSON; native file UI not exercised")
            report["result"] = "passed"
            report["stage"] = "complete"
    except Exception as error:
        report["detail"] = str(error)
    finally:
        if session:
            try:
                w3c(f"/session/{session}", "DELETE", timeout=6)
            except Exception as error:
                report["sessionCleanup"] = str(error)
        if server:
            server.shutdown()
            server.server_close()
        if driver and driver.poll() is None:
            driver.terminate()
            try:
                driver.wait(timeout=6)
            except subprocess.TimeoutExpired:
                driver.kill()
                driver.wait()
        content = json.dumps(report, indent=2)
        report_path.write_text(content + "\n")
        print(content)
    return 0 if report["result"] == "passed" else 1

if __name__ == "__main__":
    raise SystemExit(main(Path(sys.argv[1])))

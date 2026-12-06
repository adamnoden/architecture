"""Independent recovery proof against a production door-editor build.

Serves only static files under /architecture/. Each scenario uses a fresh browser
process, including the clean import target. Response/file delays preserve actual
worker results and actual file bytes. No application server is involved.
"""
import argparse
import hashlib
import json
import threading
from contextlib import contextmanager
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

KEY = "ovid-family-bath-door-session/1"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dist", type=Path, required=True)
    parser.add_argument("--chromium", help="Optional installed Chromium executable")
    parser.add_argument("--evidence", type=Path, help="JSON, exports and screenshots")
    args = parser.parse_args()
    root = args.dist.resolve()
    assert (root / "door.html").is_file(), "Build must contain door.html"
    temporary = TemporaryDirectory(prefix="ade-door-recovery-")
    out = args.evidence.resolve() if args.evidence else Path(temporary.name)
    out.mkdir(parents=True, exist_ok=True)
    events, network, errors, forbidden = [], [], [], []

    class StaticFiles(SimpleHTTPRequestHandler):
        def translate_path(self, path):
            if not path.startswith("/architecture/"):
                return "/nonexistent"
            file = (root / path.split("?", 1)[0][len("/architecture/"):]).resolve()
            return str(file) if file.is_relative_to(root) else "/nonexistent"

        def log_message(self, *_args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", 0), StaticFiles)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    origin = f"http://127.0.0.1:{server.server_port}/architecture/"
    url = origin + "door.html"

    def note(check, **values):
        events.append({"check": check, **values})

    def saved(page):
        return page.evaluate("key => localStorage.getItem(key)", KEY)

    def ready(page, centre):
        expect(page.locator("#saved-position")).to_have_text(
            f"Kept position: {centre} mm from south datum")
        expect(page.locator("#plan svg")).to_be_visible()

    def review(page, centre):
        page.locator("#edit-position").click()
        page.locator("#door-centre").fill(str(centre))
        page.locator("#review").click()
        expect(page.locator("#review-panel")).to_be_visible()

    def export(page, name):
        with page.expect_download() as download:
            page.locator("#export").click()
        file = out / name
        download.value.save_as(file)
        return json.loads(file.read_text())

    def centre(document):
        return next(opening["centreMm"] for opening in
                    document["design"]["storeys"]["FIRST"]["openings"]
                    if opening["id"] == "FIRST/family-bath-door")

    def keep(page, position):
        review(page, position)
        page.locator("#commit").click()
        ready(page, position)
        expect(page.locator("#position-form")).to_be_hidden()

    with sync_playwright() as playwright:
        browser_version = None

        @contextmanager
        def fresh():
            nonlocal browser_version
            browser = playwright.chromium.launch(
                executable_path=args.chromium,
                args=["--no-sandbox", "--disable-dev-shm-usage",
                      "--no-zygote", "--single-process"])
            browser_version = browser.version
            context = browser.new_context(accept_downloads=True)

            def guard(route):
                request = route.request
                record = {"url": request.url, "method": request.method,
                          "type": request.resource_type}
                network.append(record)
                if request.method != "GET" or not request.url.startswith(origin):
                    forbidden.append(record)
                    route.abort()
                else:
                    route.continue_()

            context.route("**/*", guard)
            context.on("page", lambda page: page.on(
                "pageerror", lambda error: errors.append(str(error))))
            try:
                yield context
            finally:
                # Some single-process builds share storage between contexts.
                # Closing the whole process gives each scenario a clean profile.
                browser.close()

        try:
            with fresh() as context:
                page = context.new_page()
                page.goto(url)
                ready(page, 5900)
                assert page.locator("h1").evaluate(
                    "el => el.getBoundingClientRect().height") > 0
                baseline = export(page, "before.json")
                assert centre(baseline) == 5900 and saved(page) is None
                review(page, 5700)
                receipt = json.loads(page.locator("#receipt").text_content())
                assert receipt["transaction"]["operations"][0]["centreMm"] == 5700
                assert saved(page) is None
                page.locator("#cancel").click()
                ready(page, 5900)
                assert saved(page) is None and page.locator("#undo").is_disabled()
                note("cancel_preserves_checkpoint_and_history", passed=True)
                keep(page, 5700)
                checkpoint = saved(page)
                assert json.loads(checkpoint)["cursor"] == 1
                committed = export(page, "committed.json")
                assert centre(committed) == 5700
                assert committed["design"]["source"]["state"] == "candidate"
                page.reload()
                ready(page, 5700)
                assert saved(page) == checkpoint
                page.locator("#undo").click()
                ready(page, 5900)
                assert export(page, "undone.json") == baseline
                page.locator("#redo").click()
                ready(page, 5700)
                assert export(page, "redone.json") == committed
                note("reload_exact_undo_and_redo", passed=True, receipt=receipt)
                checkpoint = saved(page)
                page.locator("#edit-position").click()
                page.locator("#door-centre").fill("3000")
                page.locator("#review").click()
                expect(page.locator("#error")).to_contain_text("geometry-invalid")
                expect(page.locator("#review-panel")).to_be_hidden()
                assert saved(page) == checkpoint
                assert export(page, "after-rejection.json") == committed
                page.locator("#cancel").click()
                note("rejection_preserves_checkpoint_and_history", passed=True)

                # Hold delivery of one genuine worker reply, then change intent.
                page.add_init_script("""(() => {
                  const add = Worker.prototype.addEventListener;
                  Worker.prototype.addEventListener = function(type, listener, options) {
                    if (type !== 'message') return add.call(this,type,listener,options);
                    return add.call(this,type,event => {
                      if (!window.holdDoorReply) return listener(event);
                      window.holdDoorReply = false;
                      window.releaseDoorReply = () => listener(event);
                    },options);
                  };
                })()""")
                page.reload()
                ready(page, 5700)
                checkpoint = saved(page)
                page.locator("#edit-position").click()
                page.locator("#door-centre").fill("5800")
                page.evaluate("window.holdDoorReply=true")
                page.locator("#review").click()
                page.wait_for_function("typeof window.releaseDoorReply==='function'")
                page.locator("#door-centre").fill("5600")
                page.evaluate("window.releaseDoorReply()")
                expect(page.locator("#review-panel")).to_be_hidden()
                assert saved(page) == checkpoint
                assert export(page, "after-stale.json") == committed
                page.locator("#cancel").click()
                note("late_actual_worker_reply_after_new_numeric_intent", passed=True)

                review(page, 5800)
                page.evaluate("""(() => {
                  const original=Storage.prototype.setItem;
                  window.restoreWrites=()=>{Storage.prototype.setItem=original;};
                  Storage.prototype.setItem=function(key,value) {
                    if(key==='ovid-family-bath-door-session/1')
                      throw new DOMException('recovery harness quota','QuotaExceededError');
                    return original.call(this,key,value);
                  };
                })()""")
                page.locator("#commit").click()
                expect(page.locator("#error")).to_contain_text("Could not save")
                assert saved(page) == checkpoint
                assert export(page, "after-quota.json") == committed
                expect(page.locator("#saved-position")).to_contain_text("5700")
                page.evaluate("window.restoreWrites()")
                page.locator("#cancel").click()
                note("quota_failure_preserves_checkpoint_design_and_history", passed=True)
                page.screenshot(path=out / "recovery.png", full_page=True)

            with fresh() as context:
                page = context.new_page()
                page.goto(url)
                ready(page, 5900)
                assert saved(page) is None
                page.locator("#draft-file").set_input_files(out / "committed.json")
                ready(page, 5700)
                assert export(page, "imported.json") == committed
                assert page.locator("#undo").is_disabled()
                assert json.loads(saved(page))["cursor"] == 0
                note("portable_import_into_clean_process_profile", passed=True,
                     history="fresh session, as labelled for design-only export")

            with fresh() as context:
                page = context.new_page()
                page.goto(url)
                ready(page, 5900)
                keep(page, 5700)
                checkpoint = saved(page)
                for case in ("future-schema", "invalid-history", "changed-width"):
                    malformed = json.loads(checkpoint)
                    if case == "future-schema":
                        malformed["schema"] = "ade-door-session/999"
                    elif case == "invalid-history":
                        malformed["centres"] = [3000]
                    else:
                        basis = json.loads(malformed["basis"])
                        opening = next(value for value in
                            basis["design"]["storeys"]["FIRST"]["openings"]
                            if value["id"] == "FIRST/family-bath-door")
                        opening["widthMm"] = 800
                        malformed["basis"] = json.dumps(basis)
                    raw = json.dumps(malformed)
                    page.evaluate("([key,value])=>localStorage.setItem(key,value)",
                                  [KEY, raw])
                    page.reload()
                    expect(page.locator("#error")).to_contain_text(
                        "Saved draft could not be restored")
                    assert saved(page) == raw
                    note("malformed_saved_record_retained", case=case, passed=True)

            with fresh() as context:
                page = context.new_page()
                page.add_init_script("""(() => {
                  const text=File.prototype.text;
                  File.prototype.text=function() {
                    const result=text.call(this);
                    if(this.name==='first.json') return new Promise(resolve =>
                      window.releaseFirstImport=async()=>{resolve(await result);});
                    if(this.name==='last.json') return new Promise(resolve =>
                      window.releaseLastImport=async()=>{resolve(await result);});
                    return result;
                  };
                })()""")
                page.goto(url)
                ready(page, 5900)
                for name, file in (("first.json", "committed.json"),
                                   ("last.json", "before.json")):
                    page.locator("#draft-file").set_input_files({"name": name,
                        "mimeType": "application/json", "buffer": (out / file).read_bytes()})
                page.wait_for_function("typeof window.releaseLastImport==='function'")
                page.evaluate("window.releaseFirstImport()")
                page.evaluate("window.releaseLastImport()")
                expect(page.locator("#notice")).to_contain_text("Imported")
                assert export(page, "newest-file.json") == baseline
                note("latest_file_selection_wins_actual_read_order", passed=True)

            with fresh() as context:
                first, second = context.new_page(), context.new_page()
                first.goto(url)
                ready(first, 5900)
                second.goto(url)
                ready(second, 5900)
                keep(first, 5700)
                checkpoint = saved(first)
                review(second, 5800)
                second.locator("#commit").click()
                expect(second.locator("#error")).not_to_be_empty()
                assert saved(second) == checkpoint
                assert centre(export(second, "conflicted-tab.json")) == 5900
                first.reload()
                ready(first, 5700)
                note("old_tab_cannot_overwrite_new_checkpoint", passed=True,
                     message=second.locator("#error").text_content())

            with fresh() as context:
                page = context.new_page()
                page.add_init_script("""Object.defineProperty(Navigator.prototype,
                    'locks', {configurable:true,get:()=>undefined})""")
                page.goto(url)
                ready(page, 5900)
                original = export(page, "no-lock-before.json")
                review(page, 5700)
                page.locator("#commit").click()
                expect(page.locator("#error")).to_contain_text("lock support")
                assert saved(page) is None
                assert export(page, "no-lock-after.json") == original
                note("missing_cross_tab_lock_holds_save_and_keeps_export", passed=True)

            with fresh() as context:
                page = context.new_page()
                page.goto(url)
                ready(page, 5900)
                original = export(page, "held-lock-before.json")
                review(page, 5700)
                page.evaluate("""() => {
                  navigator.locks.request('ovid-family-bath-door-session/1',
                    () => new Promise(resolve => {window.releaseSaveLock=resolve;}));
                }""")
                page.wait_for_function("typeof window.releaseSaveLock==='function'")
                page.locator("#commit").click()
                expect(page.locator("#commit")).to_be_disabled()
                page.locator("#door-centre").fill("5800")
                page.evaluate("window.releaseSaveLock()")
                expect(page.locator("#error")).to_contain_text("changed while waiting")
                assert saved(page) is None
                assert export(page, "held-lock-after.json") == original
                note("numeric_intent_changed_while_save_lock_waits", passed=True)

            assert not errors, errors
            assert not forbidden, forbidden
            assert any("plan-worker" in request["url"] for request in network)
            result = {"browser": browser_version, "subpath": "/architecture/",
                      "checks": events, "requests": network, "pageErrors": errors,
                      "forbiddenRequests": forbidden,
                      "artifactSha256": {str(file.relative_to(root)):
                          hashlib.sha256(file.read_bytes()).hexdigest()
                          for file in sorted(root.rglob("*")) if file.is_file()}}
            (out / "recovery-results.json").write_text(json.dumps(result, indent=2))
            print(f"PASS {len(events)} recovery checks; {len(network)} static GETs; "
                  f"Chromium {browser_version}; no backend or external requests")
        finally:
            server.shutdown()
            temporary.cleanup()


if __name__ == "__main__":
    main()

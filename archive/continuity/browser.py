"""Serve only the project docs to isolated Chrome test contexts on loopback."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os, subprocess, threading, sys

missing = []
class Quiet(SimpleHTTPRequestHandler):
    def log_request(self, code="-", size="-"):
        if int(code) >= 400 and self.path != "/favicon.ico":
            missing.append((code, self.path))

    def log_message(self, *args):
        pass

cases = {
    "installation": ("archive/installation/browser.mjs", "781a-ipl.html"),
    "ipl": ("verify-781a-ipl.mjs", "781a-ipl.html"),
    "day": ("verify-781a-six.mjs", "781a-ipl.html", "--day"),
    "layout": ("verify-layout-browser.mjs", "layout.html"),
    "dcap": ("verify-dcap-browser.mjs", "dcap-terminal.html"),
}
out = Path("build/continuity")
out.mkdir(parents=True, exist_ok=True)
failed = []
with ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory="docs")) as http:
    threading.Thread(target=http.serve_forever, daemon=True).start()
    for case in sys.argv[1:] or cases:
        script, page, *options = cases[case]
        url = f"http://127.0.0.1:{http.server_port}/{page}"
        with (out / (case + ".log")).open("w") as log:
            env = os.environ.copy()
            if case == "ipl":
                env["SYSGEN"] = "1"
            result = subprocess.run(["node", script, url, *options], env=env,
                                    stdout=log, stderr=subprocess.STDOUT)
        print(case, result.returncode, flush=True)
        if result.returncode:
            failed.append(case)
    http.shutdown()
if missing:
    raise SystemExit(str(missing))
if failed:
    raise SystemExit(", ".join(failed))

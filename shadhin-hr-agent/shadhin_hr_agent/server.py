"""Web chat server (stdlib only). Run: python -m shadhin_hr_agent serve"""
from __future__ import annotations

import base64
import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlparse

from .brain import Brain
from .core import Master

ROOT = Path(__file__).resolve().parent.parent
MASTER = Path(os.environ.get("MASTER_FILE", ROOT / "data" / "master.xlsx"))
OUT = ROOT / "output"
brain = Brain(MASTER, OUT)


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def _send(self, code, body, ctype="application/json"):
        raw = body if isinstance(body, bytes) else json.dumps(body, ensure_ascii=False, default=str).encode()
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(raw)))
        self.end_headers()
        self.wfile.write(raw)

    def _auth_ok(self):
        token = os.environ.get("AGENT_TOKEN", "")
        return not token or self.headers.get("X-Agent-Token") == token

    def do_GET(self):
        path = urlparse(self.path).path
        if path == "/":
            html = (ROOT / "static" / "index.html").read_bytes()
            return self._send(200, html, "text/html; charset=utf-8")
        if path == "/api/health":
            ok = MASTER.exists()
            info = {"ok": ok, "agent": "Shadhin HR Agent", "master": MASTER.name,
                    "brain": "llm" if os.environ.get("LLM_API_KEY") else "offline-expert (set LLM_API_KEY for full AI brain)"}
            if ok:
                try:
                    m = Master.load(MASTER)
                    info.update({"partners": len(m.partners), "periods": len(m.periods),
                                 "last_period": m.periods[-1].name if m.periods else None})
                except Exception as e:
                    info.update({"ok": False, "error": str(e)})
            return self._send(200, info)
        if path == "/api/download/master":
            if not self._auth_ok():
                return self._send(401, {"error": "unauthorized"})
            if MASTER.exists():
                return self._send(200, MASTER.read_bytes(),
                                  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
            return self._send(404, {"error": "master file nai"})
        if path.startswith("/assets/"):
            name = Path(unquote(path[8:])).name
            f = ROOT / "static" / "assets" / name
            if f.exists():
                return self._send(200, f.read_bytes(), "image/png")
            return self._send(404, {"error": "asset not found"})
        if path.startswith("/files/"):
            name = Path(unquote(path[7:])).name
            f = OUT / name
            if f.exists() and f.is_file():
                ctype = "application/pdf" if name.endswith(".pdf") else "application/octet-stream"
                return self._send(200, f.read_bytes(), ctype)
            return self._send(404, {"error": "file not found"})
        if path == "/api/attach":
            # {filename, content_base64} -> xlsx master replaces master (validated);
            # any other file is saved to output/uploads for the agent to work on
            try:
                name = Path(str(body.get("filename", "file"))).name
                raw = base64.b64decode(body["content_base64"])
                if name.lower().endswith(".xlsx"):
                    MASTER.parent.mkdir(parents=True, exist_ok=True)
                    tmp = MASTER.with_suffix(".upload.xlsx")
                    tmp.write_bytes(raw)
                    m = Master.load(tmp)
                    tmp.replace(MASTER)
                    return self._send(200, {"ok": True, "kind": "master", "filename": name,
                                            "partners": len(m.partners), "periods": len(m.periods)})
                dest_dir = OUTPUT / "uploads"
                dest_dir.mkdir(parents=True, exist_ok=True)
                (dest_dir / name).write_bytes(raw)
                return self._send(200, {"ok": True, "kind": "file", "filename": name,
                                        "saved": f"output/uploads/{name}"})
            except Exception as e:
                return self._send(400, {"error": f"Attach rejected: {e}"})
        return self._send(404, {"error": "not found"})

    def do_POST(self):
        if urlparse(self.path).path == "/api/login":
            length = int(self.headers.get("Content-Length", 0))
            try:
                body = json.loads(self.rfile.read(length) or b"{}")
            except json.JSONDecodeError:
                body = {}
            if PASSWORD and hmac.compare_digest(str(body.get("password", "")), PASSWORD):
                raw = b'{"ok": true}'
                self.send_response(200)
                self.send_header("Content-Type", "application/json")
                self.send_header("Set-Cookie",
                                 f"agent_session={COOKIE}; HttpOnly; SameSite=Lax; Path=/; Max-Age=2592000")
                self.send_header("Content-Length", str(len(raw)))
                self.end_headers()
                self.wfile.write(raw)
                return
            return self._send(401, {"error": "wrong password"})
        if not self._auth_ok():
            return self._send(401, {"error": "unauthorized: send X-Agent-Token header"})
        length = int(self.headers.get("Content-Length", 0))
        try:
            body = json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            return self._send(400, {"error": "invalid JSON"})
        path = urlparse(self.path).path
        if path == "/api/chat":
            if not MASTER.exists():
                return self._send(400, {"error": "Master file nai. data/master.xlsx e file rakho ba /api/upload diye upload koro."})
            msg = str(body.get("message", "")).strip()
            if not msg:
                return self._send(400, {"error": "message empty"})
            return self._send(200, brain.chat(msg, str(body.get("session", "default"))))
        if path == "/api/upload":
            # {filename, content_base64} -> validates Partner Report sheet, then saves as master
            try:
                raw = base64.b64decode(body["content_base64"])
                MASTER.parent.mkdir(parents=True, exist_ok=True)
                tmp = MASTER.with_suffix(".upload.xlsx")
                tmp.write_bytes(raw)
                m = Master.load(tmp)  # validate before replacing
                tmp.replace(MASTER)
                return self._send(200, {"ok": True, "partners": len(m.partners), "periods": len(m.periods)})
            except Exception as e:
                return self._send(400, {"error": f"Upload rejected: {e}"})
        if path == "/api/attach":
            # {filename, content_base64} -> xlsx master replaces master (validated);
            # any other file is saved to output/uploads for the agent to work on
            try:
                name = Path(str(body.get("filename", "file"))).name
                raw = base64.b64decode(body["content_base64"])
                if name.lower().endswith(".xlsx"):
                    MASTER.parent.mkdir(parents=True, exist_ok=True)
                    tmp = MASTER.with_suffix(".upload.xlsx")
                    tmp.write_bytes(raw)
                    m = Master.load(tmp)
                    tmp.replace(MASTER)
                    return self._send(200, {"ok": True, "kind": "master", "filename": name,
                                            "partners": len(m.partners), "periods": len(m.periods)})
                dest_dir = OUTPUT / "uploads"
                dest_dir.mkdir(parents=True, exist_ok=True)
                (dest_dir / name).write_bytes(raw)
                return self._send(200, {"ok": True, "kind": "file", "filename": name,
                                        "saved": f"output/uploads/{name}"})
            except Exception as e:
                return self._send(400, {"error": f"Attach rejected: {e}"})
        return self._send(404, {"error": "not found"})


LOGIN_PAGE = """<!doctype html><html><head><meta charset=utf-8>
<meta name=viewport content="width=device-width,initial-scale=1"><title>Shadhin HR Agent</title>
<style>body{margin:0;font-family:Inter,system-ui,sans-serif;background:linear-gradient(150deg,#04263c,#065a80 70%,#0098d8);
height:100dvh;display:flex;align-items:center;justify-content:center}
.card{background:#fff;border-radius:20px;padding:34px 30px;width:min(360px,90vw);box-shadow:0 24px 60px #0004;text-align:center}
.card h1{font-size:19px;margin:14px 0 4px;color:#12263a}.card p{font-size:13px;color:#5b7186;margin:0 0 20px}
input{width:100%;box-sizing:border-box;padding:13px 15px;border-radius:12px;border:1px solid #cfdde8;font-size:15px;margin-bottom:12px}
button{width:100%;padding:13px;border:0;border-radius:12px;background:#0098d8;color:#fff;font-weight:700;font-size:15px;cursor:pointer}
#err{color:#d92d20;font-size:13px;min-height:18px}</style></head><body>
<div class=card><img src="/assets/shadhin-logo.png" style="height:46px">
<h1>Shadhin HR Agent</h1><p>Password protected. Chhayful, password dao.</p>
<input type=password id=p placeholder="Password" autocomplete=current-password>
<button onclick="go()">Unlock</button><div id=err></div></div>
<script>async function go(){const r=await fetch('/api/login',{method:'POST',
headers:{'Content-Type':'application/json'},body:JSON.stringify({password:document.getElementById('p').value})});
if(r.ok)location.reload();else document.getElementById('err').textContent='Wrong password, abar try koro.'}
document.getElementById('p').onkeydown=e=>{if(e.key==='Enter')go()}</script></body></html>"""


def serve(host="127.0.0.1", port=8765):
    print(f"Shadhin HR Agent: http://{host}:{port}  (master: {MASTER})")
    ThreadingHTTPServer((host, port), Handler).serve_forever()

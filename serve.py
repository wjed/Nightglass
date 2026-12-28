"""Run Nightglass locally with a standard Python 3 installation."""
import argparse
import errno
import io
import json
import secrets
import socket
import sys
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

ROOT = Path(__file__).resolve().parent / "web"
HOST = "127.0.0.1"
PORT = 8765


class LocalServer(ThreadingHTTPServer):
    live = None
    # Windows normally permits a second process to reuse the same binding.
    allow_reuse_address = sys.platform != "win32"

    def server_bind(self):
        if sys.platform == "win32":
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()


class Assets(SimpleHTTPRequestHandler):
    timeout = 15
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".json": "application/json",
        ".css": "text/css",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_head(self):
        if self.path.partition("?")[0] == "/":
            self.path = "/index.html"
        if self.server.live:
            if self.headers.get('Host') != f'{HOST}:{self.server.server_port}':
                self.send_error(403)
                return
            if self.path.partition('?')[0] == '/index.html':
                tag = f'<meta name="nightglass-session" content="{self.server.token}">'
                if self.server.live.ronin:
                    tag += '<meta name="nightglass-ronin" content="ready">'
                if self.server.live.index:
                    tag += '<meta name="nightglass-bank" content="ready">'
                page = (ROOT/'index.html').read_bytes().replace(b'<head>', b'<head>'+tag.encode())
                self.send_response(200)
                self.send_header('Content-Type','text/html; charset=utf-8')
                self.send_header('Content-Length',str(len(page)))
                self.end_headers()
                return io.BytesIO(page)
        try:
            path = Path(self.translate_path(self.path)).resolve()
            if ROOT in path.parents and path.is_file():
                return super().send_head()
        except (OSError, ValueError, RuntimeError):
            pass
        self.send_error(404, "Asset not found")

    def respond(self, code, payload):
        content = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(content)))
        self.end_headers()
        self.wfile.write(content)

    def do_POST(self):
        if not self.server.live or self.path != '/api/case':
            return self.respond(404, {'error':'Live mode is off.'})
        host = f'{HOST}:{self.server.server_port}'
        if (self.headers.get('Host') != host or self.headers.get('Origin') != 'http://'+host
                or self.headers.get('Sec-Fetch-Site','same-origin') != 'same-origin'
                or self.headers.get('Content-Type') != 'application/json'
                or not secrets.compare_digest(self.headers.get('X-Nightglass','').encode(), self.server.token.encode())):
            return self.respond(403, {'error':'Open this local server directly and refresh.'})
        from case_ai import CaseError
        try:
            size = int(self.headers.get('Content-Length','0'))
            if not 0 < size <= 4096:
                raise ValueError()
            data = json.loads(self.rfile.read(size))
            result = self.server.live.ask(data)
        except CaseError as exc:
            return self.respond(422, {'error':str(exc)})
        except (ValueError, RecursionError):
            return self.respond(400, {'error':'Invalid case request.'})
        except Exception:
            return self.respond(500, {'error':'Unable to verify the response. Try again.'})
        self.respond(200, result)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store" if self.server.live else "no-cache")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def log_request(self, code="-", size="-"):
        if int(code) >= 400:
            super().log_request(code, size)


def bind(port, default=PORT):
    try:
        return LocalServer((HOST, default if port is None else port), Assets)
    except OSError as exc:
        if port is not None or exc.errno not in (errno.EADDRINUSE, errno.EACCES):
            raise
        print(f"Port {default} is busy. Using a separate local port for this window.")
        return LocalServer((HOST, 0), Assets)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="Enable local OpenAI Codex Q&A with the prepared public documents")
    parser.add_argument("--no-open", action="store_true", help="Skip opening the browser")
    parser.add_argument("--port", type=int, help=f"Use a specific port (default {PORT})")
    args = parser.parse_args()
    if args.port is not None and not 0 <= args.port <= 65535:
        parser.error("Choose a port from 1 to 65535, or 0 for an available port.")
    if not (ROOT / "index.html").is_file():
        parser.error(f"Could not find {ROOT / 'index.html'}. Keep the web folder next to serve.py.")
    reader = None
    if args.live:
        from case_ai import Reader, CaseError, codex_path
        import subprocess
        try:
            codex_path()
        except (OSError,subprocess.SubprocessError,CaseError):
            parser.error("Live mode requires Codex CLI signed in with ChatGPT. The offline launcher remains available.")
        try:
            reader = Reader()
        except (OSError,ValueError,KeyError,CaseError):
            parser.error("Missing or changed documents. See README.md for the optional public document cache step.")
        print("Live cases:", ", ".join(name for name,index in [('Ronin',reader.ronin),('Bangladesh Bank',reader.index)] if index))
        print("Submitted questions and selected public passages go to OpenAI through Codex. Use only public material.")
    try:
        server = bind(args.port, 8766 if reader else PORT)
    except OSError as exc:
        parser.error(f"Could not start the local server ({exc}). Try python serve.py --port 0")
    with server:
        server.live = reader
        server.token = secrets.token_hex(32)
        url = f"http://{HOST}:{server.server_port}/"
        print(f"Nightglass is ready at {url}")
        print("Keep this window open while presenting. Press Ctrl+C to stop.", flush=True)
        if not args.no_open:
            Thread(target=webbrowser.open, args=(url,), daemon=True).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\nNightglass stopped.")


if __name__ == "__main__":
    main()

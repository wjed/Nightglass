"""Run Nightglass locally with a standard Python 3 installation."""
import argparse
import errno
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
        try:
            path = Path(self.translate_path(self.path)).resolve()
            if ROOT in path.parents and path.is_file():
                return super().send_head()
        except (OSError, ValueError, RuntimeError):
            pass
        self.send_error(404, "Asset not found")

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        super().end_headers()

    def log_request(self, code="-", size="-"):
        if int(code) >= 400:
            super().log_request(code, size)


def bind(port):
    try:
        return LocalServer((HOST, PORT if port is None else port), Assets)
    except OSError as exc:
        if port is not None or exc.errno not in (errno.EADDRINUSE, errno.EACCES):
            raise
        print(f"Port {PORT} is busy. Using a separate local port for this window.")
        return LocalServer((HOST, 0), Assets)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-open", action="store_true", help="Skip opening the browser")
    parser.add_argument("--port", type=int, help=f"Use a specific port (default {PORT})")
    args = parser.parse_args()
    if args.port is not None and not 0 <= args.port <= 65535:
        parser.error("Choose a port from 1 to 65535, or 0 for an available port.")
    if not (ROOT / "index.html").is_file():
        parser.error(f"Could not find {ROOT / 'index.html'}. Keep the web folder next to serve.py.")
    try:
        server = bind(args.port)
    except OSError as exc:
        parser.error(f"Could not start the local server ({exc}). Try python serve.py --port 0")
    with server:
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

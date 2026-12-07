from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import sys
import tempfile

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import import_stock as stock

ASSETS = {"/", "/index.html", "/app.js", "/style.css", "/motion.css", "/motion.js"}


def stock_demo(north, south):
    with tempfile.TemporaryDirectory() as directory:
        folder = Path(directory)
        files = [folder / "north.csv", folder / "south.csv"]
        for path, text in zip(files, (north, south)):
            path.write_text(text, encoding="utf-8")
        return stock.ingest(files, folder / "stock.sqlite3")


def run_demo(tool, data):
    if tool != "stock" or not isinstance(data, dict):
        raise ValueError("Invalid input or endpoint.")
    north, south = data.get("north"), data.get("south")
    if not all(isinstance(text, str) and 0 < len(text) <= 8000 for text in (north, south)):
        raise ValueError("Provide both CSV batches, each at most 8,000 characters.")
    return stock_demo(north, south)

class Handler(SimpleHTTPRequestHandler):
    def reply(self, status, value):
        body = json.dumps(value).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path not in ASSETS:
            self.send_error(404)
        else:
            super().do_GET()

    def do_POST(self):
        if self.headers.get("Host") != "127.0.0.1:8011" or self.headers.get(
            "Origin", "http://127.0.0.1:8011"
        ) != "http://127.0.0.1:8011":
            self.reply(403, {"error": "Open the local workbench at http://127.0.0.1:8011."})
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if not 0 < length <= 48_000 or self.headers.get_content_type() != "application/json":
                raise ValueError("Expected a small JSON request.")
            payload = json.loads(self.rfile.read(length))
            tool = self.path.removeprefix("/api/")
            if tool == self.path:
                raise ValueError("Unknown endpoint.")
            value = run_demo(tool, payload)
        except (ValueError, TypeError) as error:
            self.reply(400, {"error": str(error)})
        else:
            self.reply(200, value)


if __name__ == "__main__":
    handler = partial(Handler, directory=Path(__file__).resolve().parent)
    with ThreadingHTTPServer(("127.0.0.1", 8011), handler) as server:
        print("Inventory Import Monitor is ready at http://127.0.0.1:8011", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

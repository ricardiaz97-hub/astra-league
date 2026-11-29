"""Dev server: python -m http.server with no-store, so the browser always loads the latest index.html.
Usage: python tools/serve.py [port]  (from the repo root)"""
import sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer


class NoCache(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


ThreadingHTTPServer(('', int(sys.argv[1]) if len(sys.argv) > 1 else 8000), NoCache).serve_forever()

"""Wild Escape backend — zero-dependency Python stdlib only.

Run:  python3 backend/app.py   then open http://localhost:8000

Serves the frontend same-origin and the JSON API.  API keys are read only
from environment / repo-root .env (config.py), are used only server-side
by providers.py, and are never returned, logged or served to the browser.
Detector + offline assistant work with no key at all.
"""
import json
import mimetypes
import os
import sys
import threading
import time
from collections import defaultdict, deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlparse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from config import FRONTEND_DIR, VERSION, configured_provider_names, env_int, provider_configured  # noqa: E402
from data_service import DATA  # noqa: E402
from detector import ValidationError, compare, predict_with_alternatives  # noqa: E402
from providers import provider_status  # noqa: E402
import assistant  # noqa: E402
from report import build_report  # noqa: E402

MAX_BODY_BYTES = 64 * 1024
CHAT_RATE_LIMIT = env_int("CHAT_RATE_LIMIT_PER_MINUTE", 30, minimum=1, maximum=600)
_rate_lock = threading.Lock()
_rate_hits = defaultdict(deque)

SECURITY_HEADERS = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
    "Referrer-Policy": "no-referrer",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "Content-Security-Policy": (
        "default-src 'self'; script-src 'self'; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "img-src 'self' data: blob: https://tile.openstreetmap.org; "
        "connect-src 'self'; font-src 'self' data: https://fonts.gstatic.com; "
        "frame-src https://www.google.com; object-src 'none'; base-uri 'self'"
    ),
}


def _rate_limited(ip):
    now = time.time()
    with _rate_lock:
        hits = _rate_hits[ip]
        while hits and hits[0] < now - 60:
            hits.popleft()
        if len(hits) >= CHAT_RATE_LIMIT:
            return True
        hits.append(now)
        return False


class Handler(BaseHTTPRequestHandler):
    server_version = "WildEscape/" + VERSION

    def log_message(self, *args):
        pass  # never log request details that could carry user content

    # ------------------------------------------------------------- responses
    def _send(self, body, code=200, content_type="application/json", cache=None):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False).encode("utf-8")
        elif isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        for key, value in SECURITY_HEADERS.items():
            self.send_header(key, value)
        if cache:
            self.send_header("Cache-Control", cache)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _error(self, code, message, field=None):
        error = {"code": code, "message": message}
        if field:
            error["field"] = field
        self._send({"error": error}, code=code)

    # ---------------------------------------------------------------- static
    def _serve_static(self, path):
        relative = "index.html" if path in ("/", "") else unquote(path).lstrip("/")
        # Block dotfiles and anything escaping frontend/.
        if any(part.startswith(".") for part in relative.split("/")):
            self._error(404, "Not found.")
            return
        frontend_root = os.path.realpath(FRONTEND_DIR)
        target = os.path.realpath(os.path.join(frontend_root, relative))
        if target != frontend_root and not target.startswith(frontend_root + os.sep):
            self._error(404, "Not found.")
            return
        if os.path.isdir(target):
            target = os.path.join(target, "index.html")
        if not os.path.isfile(target):
            self._error(404, "Not found.")
            return
        content_type, _ = mimetypes.guess_type(target)
        if target.endswith(".js"):
            content_type = "application/javascript; charset=utf-8"
        elif target.endswith(".css"):
            content_type = "text/css; charset=utf-8"
        elif target.endswith(".html"):
            content_type = "text/html; charset=utf-8"
        elif target.endswith(".geojson"):
            content_type = "application/geo+json"
        elif not content_type:
            content_type = "application/octet-stream"
        with open(target, "rb") as handle:
            body = handle.read()
        cache = "public, max-age=86400" if "/vendor/" in target else "no-cache"
        self._send(body, content_type=content_type, cache=cache)

    # ------------------------------------------------------------------- GET
    def do_GET(self):
        parsed = urlparse(self.path)
        path, query = parsed.path, parse_qs(parsed.query)
        try:
            if path == "/api/health":
                stats = DATA.stats()["computed"]
                self._send({
                    "status": "ok", "version": VERSION,
                    "detector_ready": True,
                    "assistant_ready": True,
                    "knowledge_chunks": len(assistant.load_knowledge()),
                    "providers_configured": configured_provider_names(),
                    "providers": provider_configured(),
                    "provider_status": provider_status(),
                    "offline_assistant": True,
                    "datasets": {
                        "species": len(DATA.species), "habitats": len(DATA.habitats),
                        "districts": stats["geography"]["districts"],
                        "provinces": stats["geography"]["provinces"],
                        "gbif_map_points": stats["gbif"]["map_points"],
                        "forest_loss_years": len(DATA.forest_loss),
                        "nasa_power_places": len(DATA.nasa_places),
                    },
                })
            elif path == "/api/stats":
                self._send(DATA.stats())
            elif path == "/api/species":
                self._send({"count": len(DATA.species), "species": DATA.species,
                            "label": "Prototype estimate — curated species profiles; GBIF counts are observed records, not population size."})
            elif path == "/api/habitats":
                self._send({"count": len(DATA.habitats), "habitats": DATA.habitats,
                            "label": "Prototype estimate — curated habitat profiles, not official real-time measurements."})
            elif path == "/api/datasets":
                datasets = DATA.datasets()
                self._send({"count": len(datasets), "datasets": datasets})
            elif path == "/api/charts/forest-loss":
                self._send(DATA.forest_loss_chart())
            elif path == "/api/charts/temperature":
                self._send(DATA.temperature_chart())
            elif path == "/api/charts/climate":
                place = (query.get("place") or [None])[0]
                if place and place not in DATA.nasa_places:
                    self._error(400, "Unknown place. Available: "
                                + ", ".join(sorted(DATA.nasa_places)), "place")
                    return
                self._send(DATA.climate_chart(place))
            elif path in ("/api/map/districts", "/api/map/provinces", "/api/map/country"):
                kind = path.rsplit("/", 1)[1]
                geojson = DATA.map_geojson(kind)
                if not geojson or not geojson.get("features"):
                    self._error(503, "Map data currently unavailable for this layer.")
                    return
                self._send(geojson, content_type="application/geo+json",
                           cache="public, max-age=3600")
            elif path == "/api/map/occurrences":
                species = (query.get("species") or [None])[0]
                if species and DATA.find_species(species) is None:
                    self._error(400, "Unknown species filter.", "species")
                    return
                try:
                    limit = int((query.get("limit") or ["2000"])[0])
                except ValueError:
                    self._error(400, "limit must be an integer.", "limit")
                    return
                self._send(DATA.occurrences_geojson(species, limit),
                           content_type="application/geo+json")
            elif path.startswith("/api/"):
                self._error(404, "Unknown API endpoint.")
            else:
                self._serve_static(path)
        except BrokenPipeError:
            pass
        except Exception:
            self._error(500, "Internal server error.")

    do_HEAD = do_GET

    # ------------------------------------------------------------------ POST
    def _read_json(self):
        length = self.headers.get("Content-Length")
        try:
            length = int(length) if length is not None else 0
        except ValueError:
            raise ValidationError("Invalid Content-Length.", "body")
        if length > MAX_BODY_BYTES:
            raise ValidationError("Request body too large (max 64 KB).", "body")
        raw = self.rfile.read(length) if length else b"{}"
        try:
            payload = json.loads(raw.decode("utf-8") or "{}")
        except (ValueError, UnicodeDecodeError):
            raise ValidationError("Request body must be valid JSON.", "body")
        if not isinstance(payload, dict):
            raise ValidationError("Request body must be a JSON object.", "body")
        return payload

    def do_POST(self):
        path = urlparse(self.path).path
        try:
            payload = self._read_json()
            if path == "/api/predict":
                if not payload.get("species") or not payload.get("habitat"):
                    raise ValidationError("species and habitat are required.", "species")
                self._send(predict_with_alternatives(
                    payload["species"], payload["habitat"], payload))
            elif path == "/api/compare":
                current = payload.get("current_habitat") or payload.get("habitat")
                alternative = payload.get("alternative_habitat") or payload.get("alternative")
                if not payload.get("species") or not current or not alternative:
                    raise ValidationError(
                        "species, current_habitat and alternative_habitat are required.",
                        "alternative_habitat")
                self._send(compare(payload["species"], current, alternative, payload))
            elif path == "/api/report":
                self._send(build_report(payload))
            elif path == "/api/chat":
                if _rate_limited(self.client_address[0]):
                    self._error(429, "Too many chat requests. Please wait a minute.")
                    return
                self._send(assistant.chat(
                    payload.get("question", ""), payload.get("context", ""),
                    payload.get("history", [])))
            else:
                self._error(404, "Unknown API endpoint.")
        except ValidationError as exc:
            self._error(400, str(exc), exc.field)
        except BrokenPipeError:
            pass
        except Exception:
            # Deliberately generic: no internals, headers or secrets leak.
            self._error(500, "Internal server error.")


def make_server(host="0.0.0.0", port=8000):
    return ThreadingHTTPServer((host, port), Handler)


if __name__ == "__main__":
    port = env_int("PORT", 8000, minimum=1, maximum=65535)
    print(f"Wild Escape running at http://localhost:{port} "
          f"(providers configured: {', '.join(configured_provider_names()) or 'none — offline assistant'})")
    make_server(port=port).serve_forever()

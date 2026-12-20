"""Wild Escape backend tests (stdlib unittest, no network, no keys).

Run:  python3 -m unittest discover -s backend/tests -v
Boots the real server on an ephemeral port.
"""
import json
import os
import re
import sys
import threading
import unittest
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
sys.path.insert(0, os.path.join(ROOT, "backend"))
for _key in ("GROQ_API_KEY", "GEMINI_API_KEY", "NVIDIA_API_KEY", "OPENROUTER_API_KEY"):
    os.environ.pop(_key, None)

import app as backend_app  # noqa: E402

DEMO = {"species": "Red Panda", "habitat": "Langtang National Park",
        "temp_rise": 3, "rain_change": -30, "forest_loss": 40,
        "fire": 10, "flood": 0, "encroachment": 10}
SECRET_PATTERNS = [
    r"gsk_[A-Za-z0-9]{20,}", r"AIza[A-Za-z0-9_\-]{20,}", r"nvapi-[A-Za-z0-9_\-]{20,}",
    r"sk-or-[A-Za-z0-9_\-]{20,}", r"sk-[A-Za-z0-9]{32,}",
]


class BackendTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = backend_app.make_server(host="127.0.0.1", port=0)
        cls.port = cls.server.server_address[1]
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def request(self, path, payload=None, method=None):
        url = f"http://127.0.0.1:{self.port}{path}"
        data = json.dumps(payload).encode() if payload is not None else None
        req = urllib.request.Request(
            url, data=data, method=method or ("POST" if data else "GET"),
            headers={"Content-Type": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=10) as response:
                body = response.read().decode("utf-8", "replace")
                return response.status, dict(response.headers), body
        except urllib.error.HTTPError as exc:
            return exc.code, dict(exc.headers), exc.read().decode("utf-8", "replace")

    def get_json(self, path):
        status, _, body = self.request(path)
        self.assertEqual(status, 200, body[:300])
        return json.loads(body)

    def post_json(self, path, payload):
        status, _, body = self.request(path, payload)
        self.assertEqual(status, 200, body[:300])
        return json.loads(body)

    def test_health_no_key_reveal(self):
        health = self.get_json("/api/health")
        self.assertEqual(health["status"], "ok")
        self.assertTrue(health["detector_ready"])
        self.assertEqual(health["providers_configured"], [])
        self.assertEqual(set(health["providers"].values()), {False})
        self.assertEqual(health["datasets"]["districts"], 75)
        self.assertNotRegex(json.dumps(health), "|".join(SECRET_PATTERNS))

    def test_stats_computed_from_real_data(self):
        stats = self.get_json("/api/stats")
        self.assertEqual(stats["tree_cover_loss_ha_2001_2024"], 52133)
        self.assertEqual(stats["agriculture_loss_ha"], 23320)
        self.assertEqual(stats["wildfire_loss_ha"], 4845)
        self.assertEqual(stats["temp_anomaly_2024_c"], 0.87)
        self.assertEqual(stats["forest_share_2025_pct"], 43.71)
        self.assertEqual(stats["species_points"], 1142)
        self.assertEqual(stats["computed"]["tree_cover_loss"]["peak_year"], 2009)
        self.assertAlmostEqual(
            stats["computed"]["correlations_2001_2024"]["temp_anomaly_vs_wildfire_loss_r"],
            0.49, delta=0.02)

    def test_species_habitats_datasets(self):
        self.assertEqual(self.get_json("/api/species")["count"], 6)
        self.assertEqual(self.get_json("/api/habitats")["count"], 13)
        datasets = self.get_json("/api/datasets")["datasets"]
        self.assertGreaterEqual(len(datasets), 8)
        for dataset in datasets:
            for field in ("name", "publisher", "period", "coverage", "units",
                          "limitations", "source"):
                self.assertIn(field, dataset)

    def test_charts(self):
        forest = self.get_json("/api/charts/forest-loss")
        self.assertEqual(len(forest["series"]), 24)
        self.assertEqual(forest["peak"]["year"], 2009)
        temp = self.get_json("/api/charts/temperature")
        self.assertTrue(any(p["year"] == 2024 and abs(p["anomaly_c"] - 0.87) < 0.01
                            for p in temp["series"]))
        climate = self.get_json("/api/charts/climate?place=sagarmatha")
        place = climate["places"]["sagarmatha"]
        self.assertAlmostEqual(place["warming_c_per_decade"], 0.22, delta=0.03)
        status, _, _ = self.request("/api/charts/climate?place=atlantis")
        self.assertEqual(status, 400)

    def test_predict_demo_calibration(self):
        result = self.post_json("/api/predict", DEMO)
        self.assertEqual(result["status"], "CRITICAL")
        self.assertEqual(result["risk_score"], 72)
        self.assertEqual(len(result["stress_breakdown"]), 7)
        top = result["alternatives"][0]
        self.assertEqual(top["habitat"], "Makalu Barun National Park")
        self.assertEqual(top["match_pct"], 86)
        self.assertEqual(top["status"], "SAFE")
        self.assertEqual([a["habitat"] for a in result["alternatives"][1:]],
                         ["Sagarmatha National Park", "Kanchenjunga Conservation Area",
                          "Annapurna Conservation Area"])

    def test_predict_validation(self):
        for payload, field in [
                ({**DEMO, "temp_rise": 9}, "temp_rise"),
                ({**DEMO, "rain_change": -80}, "rain_change"),
                ({**DEMO, "species": "Dragon"}, "species"),
                ({**DEMO, "habitat": "Moon"}, "habitat"),
                ({"species": "Red Panda"}, "species")]:
            status, _, body = self.request("/api/predict", payload)
            self.assertEqual(status, 400, body)
            self.assertEqual(json.loads(body)["error"]["field"], field)

    def test_compare_and_report_formats(self):
        comparison = self.post_json("/api/compare", {
            **DEMO, "current_habitat": "Langtang National Park",
            "alternative_habitat": "Makalu Barun National Park"})
        self.assertEqual(comparison["alternative"]["status"], "SAFE")
        self.assertTrue(any(row["field"] == "risk_score"
                            for row in comparison["comparison"]))
        for fmt, needle in [("text", "CRITICAL"), ("json", "Makalu Barun"),
                            ("csv", "match_pct")]:
            report = self.post_json("/api/report", {**DEMO, "format": fmt})
            self.assertEqual(report["format"], fmt)
            self.assertIn(needle, report["content"])
            self.assertTrue(report["filename"].startswith("wild-escape-"))
        status, _, _ = self.request("/api/report", {**DEMO, "format": "pdf"})
        self.assertEqual(status, 400)

    def test_chat_offline_grounded_and_bilingual(self):
        result = self.post_json("/api/chat", {
            "question": "Why is Langtang critical for red panda?", "context": DEMO})
        self.assertTrue(result["offline"])
        self.assertIn("72", result["answer"])
        self.assertIn("Makalu Barun", result["answer"])
        roman = self.post_json("/api/chat", {"question": "red panda kina critical cha?"})
        self.assertEqual(roman["language"], "ne-roman")
        self.assertIn("cha", roman["answer"])
        devanagari = self.post_json("/api/chat",
                                    {"question": "नेपालमा कति जङ्गल हरायो?"})
        self.assertEqual(devanagari["language"], "ne-devanagari")
        self.assertIn("52,133", devanagari["answer"])
        status, _, _ = self.request("/api/chat", {"question": ""})
        self.assertEqual(status, 400)

    def test_map_geojson_and_occurrences_inside_nepal(self):
        districts = self.get_json("/api/map/districts")
        self.assertEqual(len(districts["features"]), 75)
        self.assertEqual(len(self.get_json("/api/map/provinces")["features"]), 7)
        self.assertEqual(len(self.get_json("/api/map/country")["features"]), 1)
        occurrences = self.get_json("/api/map/occurrences")
        self.assertEqual(occurrences["metadata"]["count"], 1142)
        for feature in occurrences["features"]:
            lon, lat = feature["geometry"]["coordinates"][:2]
            self.assertTrue(80.0 <= lon <= 88.3, (lon, lat))
            self.assertTrue(26.3 <= lat <= 30.5, (lon, lat))
        pandas = self.get_json("/api/map/occurrences?species=Red%20Panda")
        self.assertEqual(pandas["metadata"]["count"], 35)

    def test_static_serving_and_traversal_blocked(self):
        status, headers, body = self.request("/")
        self.assertEqual(status, 200)
        self.assertIn("Wild Escape", body)
        self.assertIn("Content-Security-Policy", headers)
        for path in ("/css/tokens.css", "/js/chat.js", "/vendor/leaflet.js"):
            status, _, _ = self.request(path)
            self.assertEqual(status, 200, path)
        for path in ("/../backend/app.py", "/%2e%2e/.env", "/../.env",
                     "/js/../../backend/config.py"):
            status, _, body = self.request(path)
            self.assertIn(status, (400, 404), path)
            self.assertNotIn("API_KEY", body)

    def test_secret_scan_frontend_and_repo(self):
        pattern = re.compile("|".join(SECRET_PATTERNS))
        offenders = []
        for base, dirs, files in os.walk(ROOT):
            dirs[:] = [d for d in dirs if d not in (".git", "__pycache__")]
            for name in files:
                if name == ".env":
                    continue
                path = os.path.join(base, name)
                if os.path.getsize(path) > 8_000_000:
                    continue
                try:
                    with open(path, encoding="utf-8", errors="ignore") as handle:
                        text = handle.read()
                except OSError:
                    continue
                if pattern.search(text):
                    offenders.append(os.path.relpath(path, ROOT))
        self.assertEqual(offenders, [])
        with open(os.path.join(ROOT, ".gitignore")) as handle:
            self.assertIn(".env", handle.read().splitlines())

    def test_setup_keys_script_safe(self):
        import setup_keys
        import tempfile
        with tempfile.TemporaryDirectory() as tmp:
            path = os.path.join(tmp, ".env")
            setup_keys.write_env({"GROQ_API_KEY": "test-value-123"}, path=path)
            self.assertEqual(setup_keys.configured_names(
                setup_keys.read_existing(path)), ["Groq"])
            if os.name == "posix":
                self.assertEqual(oct(os.stat(path).st_mode)[-3:], "600")


if __name__ == "__main__":
    unittest.main()

"""Run python tests/test_bridge.py. All remote calls replaced before invocation."""
from base64 import b64encode
import http.client
from io import BytesIO
import json
import os
from pathlib import Path
import shutil
import sys
import threading
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import bridge


def png(visible):
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new("RGB", (650, 130), "white")
    if visible:
        draw = ImageDraw.Draw(im)
        draw.text((18, 22), "Total: 12345", fill=(0, 0, 220), font=ImageFont.load_default(size=64))
    stream = BytesIO()
    im.save(stream, format="PNG")
    return "data:image/png;base64," + b64encode(stream.getvalue()).decode()


def simulated(content):
    return {"model": "test-only", "status": "completed",
            "output": [{"type": "message", "content": [{"type": "output_text", "text": json.dumps(content)}]}]}


class AdapterTests(unittest.TestCase):
    source = {"purpose": "review", "text": "特例。申込書には金額100と記載。"}

    @classmethod
    def setUpClass(cls):
        cls.server = bridge.ThreadingHTTPServer(("127.0.0.1", 0), bridge.Handler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def post(self, path, body, origin=None):
        port = self.server.server_port
        client = http.client.HTTPConnection("127.0.0.1", port, timeout=35)
        try:
            client.request("POST", path, json.dumps(body),
                           {"Content-Type": "application/json", "Origin": origin or f"http://127.0.0.1:{port}"})
            response = client.getresponse()
            return response.status, json.loads(response.read())
        finally:
            client.close()

    @unittest.skipUnless(shutil.which("tesseract"), "Tesseract unavailable")
    @patch.dict(os.environ, {"TESSERACT_LANG": "eng"})
    def test_real_local_ocr(self):
        code, body = self.post("/api/ocr", {"image": png(True)})
        self.assertEqual(code, 200, body)
        print("real OCR", body)
        self.assertIn("12345", body["text"])
        self.assertTrue(all(0 <= b["x"] < b["x"]+b["w"] <= 650 and
                            0 <= b["y"] < b["y"]+b["h"] <= 130 for b in body["boxes"]))
        self.assertEqual(self.post("/api/ocr", {"image": png(False)})[0], 422)

    @patch.dict(os.environ, {"OPENAI_API_KEY": ""})
    def test_no_key(self):
        with patch.object(bridge, "openai_responses") as upstream:
            self.assertEqual(self.post("/api/ai", self.source)[0], 503)
            upstream.assert_not_called()

    def test_input_contract(self):
        for route, body in [("/api/ocr", {"image": "https://example.org/a.png"}),
                            ("/api/ocr", {"image": "data:image/png;base64,WA=="}),
                            ("/api/ai", {"purpose": "confirm", "text": "x"}),
                            ("/api/ai", {**self.source, "url": "https://example.org"}),
                            ("/api/ai", {**self.source, "text": "x"*60001})]:
            self.assertEqual(self.post(route, body)[0], 400)
        self.assertEqual(self.post("/api/ai", self.source, "https://example.org")[0], 403)

    @patch.dict(os.environ, {"OPENAI_API_KEY": "unit-test", "OPENAI_MODEL": "candidate-test"})
    def test_simulated_schema(self):
        result = {"suggestion": "原本を確認", "quote": "金額100"}
        with patch.object(bridge, "openai_responses", return_value=simulated(result)) as upstream:
            for purpose in ("rule", "review"):
                code, body = self.post("/api/ai", {**self.source, "purpose": purpose, "image": png(True)})
                self.assertEqual(code, 200)
                self.assertEqual(body, {**result, "model": "test-only"})
                payload = upstream.call_args.args[0]
                self.assertEqual(payload["model"], "candidate-test")
                self.assertIs(payload["store"], False)
                self.assertIs(payload["text"]["format"]["strict"], True)
                self.assertEqual(payload["input"][0]["content"][1]["type"], "input_image")

    @patch.dict(os.environ, {"OPENAI_API_KEY": "unit-test"})
    def test_reject_simulated_failures(self):
        for result, expected in [
            ({"status":"incomplete"}, 502), ({"status":"completed","output":[]}, 422),
            ({"status":"completed","output":[{"type":"message","content":[{"type":"refusal"}]}]}, 422),
            (simulated({"suggestion":"確認","quote":"金額110"}), 422),
            (simulated({"suggestion":"確認","quote":"金額100","status":"適合"}), 502),
            (simulated({"suggestion":"確認","quote":None}), 502)]:
            with patch.object(bridge, "openai_responses", return_value=result):
                code, body = self.post("/api/ai", self.source)
                self.assertEqual(code, expected)
                self.assertEqual(set(body), {"error"})
        with patch.object(bridge, "openai_responses", side_effect=TimeoutError):
            self.assertEqual(self.post("/api/ai", self.source)[0], 504)


if __name__ == "__main__":
    unittest.main(verbosity=2)

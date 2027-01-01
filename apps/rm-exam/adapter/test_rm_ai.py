"""python3 -B -m unittest discover -s adapter"""
import io
import json
import unittest
from unittest.mock import patch

import rm_ai as rm


def response(value):
    msg = dict(type="message", content=[dict(type="output_text", text=json.dumps(value))])
    return io.BytesIO(json.dumps(dict(status="completed", output=[msg])).encode())


class Offline(unittest.TestCase):
    def setUp(self):
        self.q = dict(subject="営業", title="対話", caseText="取引先", prompt="何を聞くか", example="理由",
                      criteria=[dict(name="質問", levels=["不明", "理由を尋ねる"])])
        self.data = dict(mode="grade", job="private-job",
                         questions=[dict(self.q, id="private-q", version=1,
                                         criteria=[dict(self.q["criteria"][0], id="private-c")])],
                         answers=[dict(id=f"private-{i}", qid="private-q", text=v)
                                  for i, v in enumerate(["理由を尋ねる", "理由を確認", "［白紙］", ""])])
        self.mark = dict(score=1, quote="理由", reason="理由に言及", uncertain=False, alternative="")
        mock = patch.object(rm.urllib.request, "build_opener")
        self.open = mock.start().return_value.open
        self.addCleanup(mock.stop)
        env = patch.dict(rm.os.environ, OPENAI_API_KEY="offline-placeholder")
        env.start()
        self.addCleanup(env.stop)

    def test_dry(self):
        self.assertEqual(rm.run(self.data, "mock")["plannedCalls"], 2)
        self.assertTrue(rm.run(dict(mode="author", brief="対話"), "mock")["dryRun"])
        self.open.assert_not_called()

    def test_partial(self):
        valid = {"c1": self.mark}
        self.open.side_effect = [response(valid), TimeoutError(), response(valid)]
        out = rm.run(self.data, "mock", True)
        a, b, c, d = out["results"]
        self.assertEqual(a["marks"][0]["cid"], "private-c")
        self.assertIn("error", b)
        self.assertEqual(c["marks"][0]["score"], 0)
        self.assertIn("error", d)
        payload = json.loads(self.open.call_args_list[0].args[0].data)
        self.assertTrue(payload["text"]["format"]["strict"])
        self.assertFalse(payload["store"])
        self.assertNotIn("private-", str(payload))
        self.assertNotIn("理由を確認", payload["input"])
        retry = rm.run(self.data, "mock", True, out)
        self.assertEqual(self.open.call_count, 3)
        self.assertEqual(retry["results"][0], a)
        self.assertIn("marks", retry["results"][1])
        with self.assertRaises(ValueError):
            rm.run(self.data, "other", True, out)

    def test_invalid_or_incomplete(self):
        self.data["answers"] = self.data["answers"][:1]
        for change in [dict(score=True), dict(score=2), dict(quote="創作"), dict(uncertain=True)]:
            self.open.return_value = response({"c1": dict(self.mark, **change)})
            self.assertIn("error", rm.run(self.data, "mock", True)["results"][0])
        self.open.return_value = io.BytesIO(b'{"status":"incomplete","output":[]}')
        self.assertIn("error", rm.run(self.data, "mock", True)["results"][0])

    def test_author(self):
        q = dict(self.q, anchors=[dict(text=t, expected=[n], note="仮") for t, n in
                                 [("理由を確認", 1), ("確認", 0), ("質問しない", 0)]])
        data = dict(mode="author", brief="対話")
        self.open.return_value = response(q)
        self.assertEqual(rm.run(data, "mock", True)["question"], q)
        q["anchors"][0]["expected"] = [100]
        self.open.return_value = response(q)
        with self.assertRaises(ValueError):
            rm.run(data, "mock", True)


if __name__ == "__main__":
    unittest.main()

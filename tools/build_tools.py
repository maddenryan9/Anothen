"""Build src/content/tools.json: the verses on the gospel slides in the Tools tab.
(The whole-Bible reading plan is built by build_bible.py.)

- gospel: the verses on each slide of the gospel swipe-through

Same BSB verse file as build_passages.py:
    python3 tools/build_tools.py /tmp/bsb.txt
"""
import json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_passages import load, passage, TRANSLATION  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent

GOSPEL = {
    "loved": "John 3:16",
    "broken": "Romans 3:23",
    "cost": "Romans 6:23",
    "rescued": "Romans 5:8",
    "risen": "1 Corinthians 15:3-4",
    "gift": "Ephesians 2:8-9",
    "respond": "Romans 10:9",
    "new": "2 Corinthians 5:17",
    "next": "Acts 2:38",
}

def tidy(t):
    """A verse cut from a longer sentence: end it cleanly and drop an unclosed quote."""
    if t.count("“") > t.count("”"):
        t = t.replace("“", "", 1)
    t = t.rstrip()
    if t[-1] in ",;:":
        t = t[:-1] + "…"
    return t


def main(src):
    verses = load(src)
    gospel = {k: {"ref": ref.replace("-", "–"), "text": tidy(" ".join(v["t"] for v in passage(verses, ref)))} for k, ref in GOSPEL.items()}
    out = {"translation": TRANSLATION, "gospel": gospel}
    dest = ROOT / "src/content/tools.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(dest, dest.stat().st_size, "bytes")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/tmp/bsb.txt")

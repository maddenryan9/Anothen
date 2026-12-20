"""Build src/content/tools.json: the scripture behind the Tools tab.

- gospel: the verses on each slide of the gospel swipe-through
- plans: one Bible reading plan per stage, every chapter written out in full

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

# One plan per stage: (stage id, title, why, book, chapters, ...)
PLANS = [
    ("rooted", "Meet Jesus", "Walk with Jesus through the Gospel of John.", [("John", 1, 21)]),
    ("growing", "Fire & Power", "Watch the Holy Spirit fill ordinary people in Acts.", [("Acts", 1, 28)]),
    ("established", "Stand Firm", "Get grounded in who you are in Christ.",
     [("Romans", 1, 16), ("Ephesians", 1, 6), ("James", 1, 5)]),
    ("sent", "Follow & Fish", "See Jesus heal, teach and send in Mark.", [("Mark", 1, 16)]),
    ("multiplying", "Pass It On", "Paul's letters to the people he discipled.",
     [("1 Thessalonians", 1, 5), ("1 Timothy", 1, 6), ("2 Timothy", 1, 4), ("Titus", 1, 3)]),
]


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
    plans = []
    for stage, title, why, books in PLANS:
        days = []
        for book, a, b in books:
            for ch in range(a, b + 1):
                p = passage(verses, f"{book} {ch}")
                days.append({"ref": f"{book} {ch}", "verses": [[v["v"], v["t"]] for v in p]})
        plans.append({"id": stage, "stage": stage, "title": title, "why": why, "days": days})
    out = {"translation": TRANSLATION, "gospel": gospel, "plans": plans}
    dest = ROOT / "src/content/tools.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(dest, dest.stat().st_size, "bytes,", sum(len(p["days"]) for p in plans), "chapters")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/tmp/bsb.txt")

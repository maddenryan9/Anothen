"""Build src/content/moments.json from tools/moments_source.py using Berean Standard Bible text.

Usage: python3 tools/build_moments.py <path to bsb.txt> src/content/moments.json
(bsb.txt is the public-domain verse file from bereanbible.com, one "Book C:V<TAB>text" per line.)
"""
import json, os, re, sys

sys.path.insert(0, os.path.dirname(__file__))
from moments_source import MOMENTS  # noqa: E402
from build_passages import load, passage  # noqa: E402

bible, out = load(sys.argv[1]), sys.argv[2]


def verses(book, ch, v1, v2):
    vs = passage(bible, f"{book} {ch}:{v1}-{v2}")
    if len(vs) != v2 - v1 + 1:
        raise SystemExit(f"missing verses for {book} {ch}:{v1}-{v2}")
    return tidy(re.sub(r"\s+", " ", " ".join(v["t"] for v in vs)).strip())


def tidy(t):
    """Make a mid-sentence excerpt read as a standalone quote."""
    t = re.sub(r"\s*Amen\.$", "", t)
    # Drop a closing quote mark left over from speech that starts in an earlier verse.
    while t.endswith("”") and t.count("”") > t.count("“"):
        t = t[:-1].rstrip()
    t = t[0].upper() + t[1:]
    if t[-1] in ",:;":
        t = t[:-1] + "."
    return t


items = []
for i, (stage, ref, prayer, question) in enumerate(MOMENTS):
    m = re.match(r"^(.+) (\d+):(\d+)(?:-(\d+))?$", ref)
    book, ch, v1, v2 = m.group(1), int(m.group(2)), int(m.group(3)), int(m.group(4) or m.group(3))
    items.append({
        "id": f"m{i + 1:03d}", "stage": stage,
        "ref": ref.replace("-", "–"), "text": verses(book, ch, v1, v2),
        "prayer": prayer, "question": question,
    })
json.dump(items, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(items)} moments -> {out}")

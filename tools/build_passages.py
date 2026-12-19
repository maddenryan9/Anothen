"""Build src/content/passages.json: the teaching passages and memory verse of every
lesson, written out in full so they can sit on cards under the video.

Translation: Berean Standard Bible (BSB), public domain since 2023.
The text comes from a plain verse file you pass in, one verse per line:
    "John 3:16<TAB>For God so loved the world..."
which is the layout of bsb.txt from bereanbible.com. To switch translations later
(for example to the ESV once licensed), point this at another file in the same
layout and change TRANSLATION below. The app only ever reads passages.json.

    python3 tools/build_passages.py path/to/bsb.txt
"""
import json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
TRANSLATION = {"code": "BSB", "name": "Berean Standard Bible",
               "notice": "Scripture from the Berean Standard Bible (BSB), public domain."}

def load(path):
    verses = {}
    for line in open(path, encoding="utf-8-sig"):
        m = re.match(r"^(.+?) (\d+):(\d+)\t(.*)$", line.rstrip("\n"))
        if m:
            verses[(m[1], int(m[2]), int(m[3]))] = m[4].strip()
    if not verses:
        sys.exit("No verses found. Expected lines like 'John 3:16<TAB>text'.")
    return verses

ALIAS = {"Psalm": "Psalms", "Song of Songs": "Song of Solomon"}

def parse(ref):
    """'Acts 2:1–21, 38–39' -> ('Acts', [(2,1,21),(2,38,39)]); 'Psalm 1' -> whole chapter."""
    ref = ref.replace("–", "-").replace("—", "-")
    m = re.match(r"^((?:\d )?[A-Za-z ]+?) (\d+)(?::(.*))?$", ref.strip())
    if not m:
        raise ValueError(ref)
    book, ch, rest = m[1], int(m[2]), m[3]
    if rest is None:
        return book, [(ch, None, None)]
    parts = []
    for p in rest.split(","):
        p = p.strip()
        if ":" in p:  # a new chapter inside the list, e.g. "8:36"
            ch, p = p.split(":")
            ch = int(ch)
        a, _, b = p.partition("-")
        parts.append((ch, int(a), int(b or a)))
    return book, parts

def passage(verses, ref):
    book, parts = parse(ref)
    names = [book, ALIAS.get(book, book)]
    name = next((n for n in names if any(k[0] == n for k in verses)), None)
    if not name:
        raise KeyError(f"book not found: {book}")
    out = []
    for ch, a, b in parts:
        if a is None:
            vs = sorted(v for (bk, c, v) in verses if bk == name and c == ch)
            a, b = vs[0], vs[-1]
        for v in range(a, b + 1):
            t = verses.get((name, ch, v))
            if t is not None:
                out.append({"c": ch, "v": v, "t": t})
    if not out:
        raise KeyError(f"no verses for {ref}")
    return out

def main():
    verses = load(sys.argv[1])
    data = json.load(open(ROOT / "src/content/lessons.json"))
    lessons = {}
    for l in data["lessons"]:
        lessons[l["id"]] = {
            "memory": {"ref": l["memory"]["ref"], "verses": passage(verses, l["memory"]["ref"])},
            "teach": [{"ref": r, "verses": passage(verses, r)} for r in l["teachFrom"]],
        }
    out = {"translation": TRANSLATION, "lessons": lessons}
    (ROOT / "src/content/passages.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n")
    n = sum(len(p["verses"]) for x in lessons.values() for p in x["teach"])
    print(f"wrote {len(lessons)} lessons, {n} teaching verses ({TRANSLATION['code']})")

if __name__ == "__main__":
    main()

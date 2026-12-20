"""Build the whole-Bible reading plan.

- src/content/bible-plan.json: the 12 phases and the books in each (small, bundled)
- public/bible/<slug>.json: every book's text, fetched one book at a time when read

Same BSB verse file as build_passages.py:
    python3 tools/build_bible.py /tmp/bsb.txt
"""
import json, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_passages import load, TRANSLATION  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
FILE_NAME = {"Psalms": "Psalm", "Song of Songs": "Song of Solomon"}  # display name -> name in bsb.txt

# Order for a new believer: Jesus first, then the church, then back to the beginning,
# switching between Old and New Testament so no one gets stuck in Leviticus early on.
PHASES = [
    ("Meet Jesus", "Who Jesus is, told by the friend who knew Him best.", ["John", "Mark", "1 John", "2 John", "3 John"]),
    ("The Spirit and the church", "The Holy Spirit comes, and the gospel is explained.",
     ["Acts", "Romans", "Galatians", "Ephesians", "Philippians", "Colossians"]),
    ("In the beginning", "Where it all started, and God rescuing His people.", ["Genesis", "Exodus"]),
    ("Daily wisdom", "Faith that works, and wisdom for everyday life.", ["James", "Proverbs"]),
    ("Jesus again", "Two more eyewitness accounts of Jesus.", ["Luke", "Matthew"]),
    ("Kings and the land", "God's people in the promised land.",
     ["Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings"]),
    ("Letters to growing churches", "How to live as the church.",
     ["1 Corinthians", "2 Corinthians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon"]),
    ("Worship and hard questions", "Songs, suffering and the meaning of life.", ["Psalms", "Job", "Ecclesiastes", "Song of Songs"]),
    ("The law, seen through Jesus", "Hebrews first, so the law points to Jesus.", ["Hebrews", "Leviticus", "Numbers", "Deuteronomy"]),
    ("Return and rebuild", "Exile, return and rebuilding.", ["1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther"]),
    ("The prophets", "God speaks through His prophets.",
     ["Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah",
      "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi"]),
    ("Finish strong", "Stand firm until Jesus returns.", ["1 Peter", "2 Peter", "Jude", "Revelation"]),
]


def slug(name):
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


def main(src):
    verses = load(src)
    books = {}
    for (bk, c, v), t in verses.items():
        books.setdefault(bk, {}).setdefault(c, []).append((v, t))
    out_dir = ROOT / "public/bible"
    out_dir.mkdir(parents=True, exist_ok=True)
    phases, seen = [], set()
    for title, why, names in PHASES:
        row = []
        for name in names:
            src_name = FILE_NAME.get(name, name)
            chs = books[src_name]
            n = max(chs)
            data = {"book": name, "translation": TRANSLATION["code"],
                    "chapters": [[[v, t] for v, t in sorted(chs[c])] for c in range(1, n + 1)]}
            (out_dir / f"{slug(name)}.json").write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
            row.append({"name": name, "slug": slug(name), "chapters": n})
            seen.add(src_name)
        phases.append({"title": title, "why": why, "books": row})
    missing = set(books) - seen
    if missing or len(seen) != 66:
        sys.exit(f"plan must cover all 66 books; missing {sorted(missing)}")
    plan = {"translation": TRANSLATION, "phases": phases}
    (ROOT / "src/content/bible-plan.json").write_text(json.dumps(plan, ensure_ascii=False, indent=1) + "\n")
    total = sum(b["chapters"] for p in phases for b in p["books"])
    print(f"{len(phases)} phases, 66 books, {total} chapters")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/tmp/bsb.txt")

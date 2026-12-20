"""Build src/content/tools.json: the verses on the gospel slides in the Tools tab.
(The whole-Bible reading plan is built by build_bible.py.)

- gospel: the verses on each slide of the gospel swipe-through
- declarations: "who I am in Christ" statements, each with its verse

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

# (group, declaration, reference). The declaration is said out loud in the first person.
DECLARATIONS = [
    ("New", "I am a new creation. The old is gone, the new has come.", "2 Corinthians 5:17"),
    ("New", "I am a child of God, born of God.", "John 1:12-13"),
    ("New", "I have been crucified with Christ. Christ lives in me.", "Galatians 2:20"),
    ("New", "My old self was crucified with Him. I am no longer a slave to sin.", "Romans 6:6"),
    ("New", "I am God's workmanship, created in Christ Jesus for good works.", "Ephesians 2:10"),
    ("Forgiven", "I am redeemed and forgiven through His blood.", "Ephesians 1:7"),
    ("Forgiven", "There is no condemnation for me, because I am in Christ Jesus.", "Romans 8:1"),
    ("Forgiven", "I am the righteousness of God in Christ.", "2 Corinthians 5:21"),
    ("Forgiven", "I am justified by faith and at peace with God.", "Romans 5:1"),
    ("Forgiven", "I have been rescued from darkness and brought into His kingdom.", "Colossians 1:13-14"),
    ("Forgiven", "The Son has set me free, and I am free indeed.", "John 8:36"),
    ("Loved", "I am chosen, holy, and dearly loved.", "Colossians 3:12"),
    ("Loved", "I am adopted as God's son or daughter. I call Him Abba, Father.", "Romans 8:15"),
    ("Loved", "I am an heir of God and a co-heir with Christ.", "Romans 8:17"),
    ("Loved", "I am Jesus' friend.", "John 15:15"),
    ("Loved", "Nothing can separate me from the love of God in Christ Jesus.", "Romans 8:38-39"),
    ("Empowered", "I am a temple of the Holy Spirit. I belong to God.", "1 Corinthians 6:19-20"),
    ("Empowered", "I have received power from the Holy Spirit to be His witness.", "Acts 1:8"),
    ("Empowered", "I can do all things through Christ who gives me strength.", "Philippians 4:13"),
    ("Empowered", "I am more than a conqueror through Him who loved me.", "Romans 8:37"),
    ("Empowered", "God gave me a spirit of power, love, and self-control, not fear.", "2 Timothy 1:7"),
    ("Empowered", "Greater is He who is in me than he who is in the world.", "1 John 4:4"),
    ("Empowered", "I have the mind of Christ.", "1 Corinthians 2:16"),
    ("Secure", "I am seated with Christ in the heavenly realms.", "Ephesians 2:6"),
    ("Secure", "I am sealed with the promised Holy Spirit.", "Ephesians 1:13"),
    ("Secure", "My life is hidden with Christ in God.", "Colossians 3:3"),
    ("Secure", "He who began a good work in me will carry it to completion.", "Philippians 1:6"),
    ("Secure", "My citizenship is in heaven.", "Philippians 3:20"),
    ("Sent", "I am the light of the world.", "Matthew 5:14"),
    ("Sent", "I am the salt of the earth.", "Matthew 5:13"),
    ("Sent", "I am an ambassador for Christ.", "2 Corinthians 5:20"),
    ("Sent", "I am a chosen people, a royal priesthood, God's own possession.", "1 Peter 2:9"),
    ("Sent", "I am a branch of the true Vine, made to bear much fruit.", "John 15:5"),
]


def tidy(t):
    """A verse cut from a longer sentence: end it cleanly and drop an unclosed quote."""
    if t.count("“") > t.count("”"):
        t = t.replace("“", "", 1)
    t = t.rstrip()
    if t[-1] in ",;:":
        t = t[:-1] + "…"
    elif t[-1].isalnum():
        t += "…"
    return t


def main(src):
    verses = load(src)
    gospel = {k: {"ref": ref.replace("-", "–"), "text": tidy(" ".join(v["t"] for v in passage(verses, ref)))} for k, ref in GOSPEL.items()}
    decl = [{"group": g, "say": say.replace("'", "’"), "ref": ref.replace("-", "–"), "text": tidy(" ".join(v["t"] for v in passage(verses, ref)))} for g, say, ref in DECLARATIONS]
    out = {"translation": TRANSLATION, "gospel": gospel, "declarations": decl}
    dest = ROOT / "src/content/tools.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(dest, dest.stat().st_size, "bytes")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/tmp/bsb.txt")

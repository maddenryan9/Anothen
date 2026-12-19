"""Turn the Anothen lesson guide (plain text export) into src/content/lessons.json.

Usage: python3 tools/import_guide.py tools/lesson-guide.txt src/content/lessons.json
"""
import json, re, sys

src, out = sys.argv[1], sys.argv[2]
lines = [l.strip() for l in open(src, encoding="utf-8").read().split("\n")]

STAGE_RE = re.compile(r"^The (Garden|Vineyard|Ridge|Mountain|Summit|Road|Beacon) \(([^)]+)\), (.+)$")
LESSON_RE = re.compile(r"^(\d+)\. (.+)$")
STAGE_IDS = {"Garden": "rooted", "Vineyard": "growing", "Ridge": "established", "Mountain": "established",
             "Summit": "sent", "Road": "sent", "Beacon": "multiplying"}

stages, lessons = [], []
stage = lesson = None
section = None


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def field(line, name):
    p = name + ":"
    return line[len(p):].strip() if line.startswith(p) else None


for line in lines:
    if not line:
        continue
    m = STAGE_RE.match(line)
    if m:
        land, name, when = m.groups()
        stage = {"id": STAGE_IDS[land], "land": "The " + land, "name": name, "when": when[0].upper() + when[1:], "lessons": []}
        stages.append(stage)
        lesson = None
        continue
    if stage and line.startswith("Stage goal:"):
        g = re.match(r"Stage goal: (.+?)\s*Stage verse: (.+?)\.?$", line)
        stage["goal"] = g.group(1).strip()
        stage["verse"] = g.group(2).strip()
        continue
    m = LESSON_RE.match(line)
    if m and stage and " · " in line or (m and stage and len(line) < 40 and not line.endswith("?")):
        num, rest = m.groups()
        parts = [p.strip() for p in rest.split(" · ")]
        title = parts[0]
        tags = parts[1:]
        lesson = {
            "id": slug(title), "num": int(num), "title": title, "stage": stage["id"],
            "milestone": "Milestone" in tags, "finale": "Stage finale" in tags,
            "bigIdea": "", "hook": "", "teachFrom": [], "memory": {"ref": "", "text": ""},
            "keyPoints": [], "quiz": [], "journal": "", "prayer": "",
            "challenge": {"required": None, "alt": None, "options": []},
            "talk": "", "deeper": "", "badge": None,
        }
        lessons.append(lesson)
        stage["lessons"].append(lesson["id"])
        section = None
        continue
    if not lesson:
        continue
    if (v := field(line, "Big idea")) is not None:
        lesson["bigIdea"] = v; section = None
    elif (v := field(line, "Hook video")) is not None:
        lesson["hook"] = v; section = None
    elif (v := field(line, "Teach from")) is not None:
        lesson["teachFrom"] = [x.strip() for x in v.split(";") if x.strip()]; section = None
    elif (v := field(line, "Memory verse")) is not None:
        mm = re.match(r'(.+?)\. "(.+)"$', v)
        lesson["memory"] = {"ref": mm.group(1), "text": mm.group(2)} if mm else {"ref": v, "text": ""}
        section = None
    elif line.startswith("Key points"):
        section = "kp"
    elif line.startswith("Quiz"):
        section = "quiz"
    elif (v := field(line, "Journal")) is not None:
        lesson["journal"] = re.sub(r"\s*Then finish with:.*$", "", v); section = None
    elif (v := field(line, "Pray it")) is not None:
        lesson["prayer"] = v; section = None
    elif line.startswith("Challenges"):
        section = "ch"
    elif (v := field(line, "Talk about it")) is not None:
        lesson["talk"] = v; section = None
    elif line.startswith("Go deeper"):
        lesson["deeper"] = line.split(":", 1)[1].strip(); section = None
    elif (v := field(line, "Badge")) is not None:
        bm = re.match(r"(.+?) \((.+)\)$", v)
        lesson["badge"] = {"name": bm.group(1), "ref": bm.group(2)} if bm else {"name": v, "ref": ""}
        section = None
    elif section == "kp":
        lesson["keyPoints"].append(line)
    elif section == "quiz":
        qm = re.match(r"([^(]+?)\s*\((.+)\)$", line)
        if qm:
            lesson["quiz"].append({"q": qm.group(1), "a": qm.group(2)})
    elif section == "ch":
        if (v := field(line, "Required")) is not None:
            lesson["challenge"]["required"] = v
        elif line.startswith("Already baptized?"):
            lesson["challenge"]["alt"] = line.split(":", 1)[1].strip()
        else:
            for lvl in ("Easy", "Medium", "Hard"):
                if (v := field(line, lvl)) is not None:
                    lesson["challenge"]["options"].append({"level": lvl, "text": v})

assert len(lessons) == 25, len(lessons)
for l in lessons:
    assert len(l["quiz"]) == 7, (l["title"], len(l["quiz"]))
    assert l["prayer"] and l["memory"]["text"] and len(l["challenge"]["options"]) == 3, l["title"]
json.dump({"stages": stages, "lessons": lessons}, open(out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(stages)} stages, {len(lessons)} lessons -> {out}")

"""Build src/content/struggles.json: "I'm struggling with..." in the Tools tab.

Each topic is one Scripture, a short teaching, a prayer, one next step and a
note on when to bring in more help. To add a topic, add it to TOPICS below.

Scripture is BSB, from the same verse file as build_passages.py:
    python3 tools/build_struggles.py /tmp/bsb.txt
"""
import json, pathlib, re, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_passages import load, TRANSLATION  # noqa: E402
from build_seasons import verse  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent

# go: an optional button under the next step, (label, route in the app)
TOPICS = [
    dict(id="anxiety", name="Anxiety", title="When your mind won't slow down",
         ref="Philippians 4:6-7",
         teaching=[
             "Feeling anxious doesn't make you a bad Christian. Paul wrote these words from prison, so he knew what it was to have real reasons to worry.",
             "He doesn't tell you to try harder to calm down. He tells you where to take it. Every worry can become a prayer, even a messy one. And God promises a peace that doesn't have to make sense, standing guard over your heart and your mind.",
         ],
         prayer="Father, my mind is racing and I'm tired of carrying this. You already know what I'm worried about, so I'm handing it to You now. Thank You that You are near and that You care for me. Holy Spirit, fill me with Your peace. Quiet my thoughts, steady my breathing and guard my heart and my mind in Christ Jesus. I trust You with today, and I trust You with tomorrow. In Jesus' name, amen.",
         step="Name the one thing weighing on you most. Take a slow breath, and tell God about it in one honest sentence.",
         go=("Add it to my prayer list", "/tools/prayer"),
         care="If anxiety is making it hard to sleep, eat or get through the day, talk to a doctor or counselor too. That isn't weak faith. God works through them."),
    dict(id="fear", name="Fear", title="When you're afraid",
         ref="Isaiah 41:10",
         teaching=[
             "God doesn't say \"do not fear\" because there is nothing hard in front of you. He says it because of who is with you.",
             "Look at His promises in this one verse. I am with you. I am your God. I will strengthen you. I will help you. I will hold you up. Courage isn't the feeling of not being scared. It's taking the next step while He holds your hand.",
         ],
         prayer="Father, I'm afraid, and I'm not going to hide that from You. Thank You that You are with me right now, in this room and in this moment. You have not given me a spirit of fear, but of power, love and self-control. Holy Spirit, fill me with courage. Strengthen me, help me and hold me up with Your right hand. I will not face this alone, because You are my God. In Jesus' name, amen.",
         step="Read Isaiah 41:10 out loud three times, slowly. Put your own name in it.",
         care="If you're afraid because someone is hurting or threatening you, God is not asking you to stay in danger. Get somewhere safe and reach out for help."),
    dict(id="shame", name="Shame", title="When you feel too far gone",
         ref="Luke 15:20-22",
         teaching=[
             "The son had a speech ready about how unworthy he was. The father was already running. He didn't wait for him to clean up first. He covered him with the best robe while he still smelled like the pigpen.",
             "Conviction says, \"That was wrong, come home.\" Shame says, \"You are what's wrong, so stay away.\" Only one of those is God's voice. In Christ you are forgiven, and you are still called son or daughter.",
         ],
         prayer="Father, I've been hiding from You, and I don't want to hide anymore. I bring You what I've done and what I can't stop replaying. I turn from my sin, and I receive Your forgiveness. Thank You that Jesus carried my shame on the cross. Take off these old clothes and put Your robe on me. Holy Spirit, remind me that I am God's child when the old voices get loud. In Jesus' name, amen.",
         step="Say this out loud: \"I am forgiven. I am God's child. I am coming home.\"",
         go=("Speak more of who I am in Christ", "/tools/declarations?group=Forgiven"),
         care="If your shame comes from something that was done to you, it was not your fault and it was not your sin. You deserve care. Tell someone safe, like a counselor."),
    dict(id="lust", name="Lust and temptation", title="When temptation feels stronger than you",
         ref="1 Corinthians 10:13",
         teaching=[
             "Being tempted is not the same as sinning. Jesus Himself was tempted. You are not the only one fighting this, and you are not disgusting for having to fight it.",
             "God promises a way out every time. Most of the time it's a simple one: put the phone down, leave the room, call a friend. And if you already fell today, don't run from God. Run to Him. His mercy is for right now, and His Spirit in you is stronger than the pull.",
         ],
         prayer="Jesus, You know what it is to be tempted, and You never gave in. I need Your strength right now. Forgive me for the times I've gone my own way, and wash me clean. Holy Spirit, fill every place in me that I've tried to fill with something else. Show me the way out and give me the courage to take it. My body is Your temple, and I belong to You. In Jesus' name, amen.",
         step="Take the way out now. Text one believer you trust: \"Pray for me, I'm being tempted.\" Then leave your phone behind and go to another room.",
         care="If you keep going back and can't stop, you're not beyond help. A pastor, counselor or recovery group can walk with you. Freedom usually grows with other people."),
    dict(id="loneliness", name="Loneliness", title="When you feel alone",
         ref="John 14:16-18",
         teaching=[
             "Jesus said this the night before the cross, to friends who were about to feel very alone. He didn't promise them they would never miss anyone. He promised them Himself. \"I will not leave you as orphans.\"",
             "The Holy Spirit is not a far-off force. He lives with you and in you, and He is here right now. God also made us to need people, so feeling lonely doesn't mean something is wrong with you. It means you were made for family.",
         ],
         prayer="Father, I feel alone, and it hurts. Thank You that You see me and that You have not left me as an orphan. Holy Spirit, You are my Comforter. Let me know You are near right now. Heal the places where I've been left out or left behind. Bring the right people into my life, and give me the courage to reach out first. Thank You that I belong to You and to Your family. In Jesus' name, amen.",
         step="Text one person right now. Try: \"Hey, I've been feeling a bit alone. Do you have time to talk this week?\"",
         go=("Invite someone to grow with me", "/circle"),
         care="If you've felt low most days for two weeks or more, please tell a doctor, a counselor or someone you trust."),
    dict(id="distant", name="Feeling distant from God", title="When God feels far away",
         ref="Psalm 13:1, 5-6",
         teaching=[
             "David loved God, and he still prayed, \"How long will You hide Your face from me?\" God put that prayer in the Bible. You can be that honest with Him too.",
             "Feelings are real, but they don't measure how close God is. David didn't wait to feel something before he trusted. He told God the truth, remembered His love and sang anyway. Dry seasons happen to people who love God. He has not moved away from you.",
         ],
         prayer="Father, You feel far away, and I miss You. I don't want to pretend. If there is anything I need to turn from, show me, and I'll bring it to You. If this is just a dry season, meet me in it. I choose to trust Your love even when I can't feel it. Holy Spirit, fill me again. Wake up my heart, and bring back the joy of my salvation. I'm here, and I'm listening. In Jesus' name, amen.",
         step="Put on one worship song and sit with God until it ends. No list, no pressure. Then read one chapter about Jesus.",
         go=("Open my Bible reading", "/tools/reading"),
         care="Sometimes feeling far from God is part of feeling low about everything. If that's you, please talk to a doctor, a counselor or your pastor."),
]


def curly(t):
    t = re.sub(r'(^|[\s(])"', r"\1“", t).replace('"', "”")
    return t.replace("'", "’")


def scripture(verses, ref):
    v = verse(verses, ref)
    v["text"] = re.sub(r"^For the choirmaster\. A Psalm of David\. ", "", v["text"])  # psalm heading, not the verse
    if v["text"].count("‘") > len(re.findall(r"’(?!\w)", v["text"])):  # the speech carries on past the last verse: close it
        v["text"] += "’"
    return v


def main(src):
    verses = load(src)
    topics = []
    for t in TOPICS:
        topics.append({
            "id": t["id"], "name": t["name"], "title": curly(t["title"]), "verse": scripture(verses, t["ref"]),
            "teaching": [curly(p) for p in t["teaching"]], "prayer": curly(t["prayer"]), "step": curly(t["step"]),
            **({"go": {"label": t["go"][0], "href": t["go"][1]}} if "go" in t else {}), "care": curly(t["care"]),
        })
    dest = ROOT / "src/content/struggles.json"
    dest.write_text(json.dumps({"translation": TRANSLATION, "topics": topics}, ensure_ascii=False, separators=(",", ":")))
    print(dest, dest.stat().st_size, "bytes")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/tmp/bsb.txt")

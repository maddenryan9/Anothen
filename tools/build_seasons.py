"""Build src/content/seasons.json: the set-apart Seasons in the Tools tab.

Ten seasons across the year. Everyone starts each one on the same date
(the dates are worked out in src/content/seasons.ts), and each day has a slot
for Ryan's short video, a reading, a word, a prayer and one step.

Scripture is BSB, from the same verse file as build_passages.py:
    python3 tools/build_seasons.py /tmp/bsb.txt

Only 21 Days of Fire has full daily content so far. The others have their
overview and theme verse; add their days to DAYS below when they are written.
"""
import json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_passages import load, passage, TRANSLATION  # noqa: E402
from build_tools import tidy  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent

# id, title, length in days, one-line promise, overview, theme verse
SEASONS = [
    ("fire", "21 Days of Fire", 21, "Start the year on fire.",
     "Three weeks of prayer and fasting to start the year. Week one returns to the altar, week two asks for the fire of the Holy Spirit, and week three carries that fire into the year ahead.",
     "Leviticus 6:13"),
    ("beloved", "Beloved", 14, "Live loved by the Father.",
     "Two weeks on the Father's love and who you are as His son or daughter, leading up to Valentine's Day.",
     "1 John 3:1"),
    ("cross", "The Road to the Cross", 40, "Walk with Jesus to the cross and out of the tomb.",
     "Forty days through the last weeks of Jesus' life, ending with Holy Week day by day and Resurrection Sunday.",
     "Isaiah 53:5"),
    ("promise", "Wait for the Promise", 10, "Ten days in the Upper Room.",
     "From the Ascension to Pentecost, the ten days the first disciples waited and prayed. Built around asking for the baptism in the Holy Spirit, ending on Pentecost Sunday.",
     "Acts 1:4-5"),
    ("sabbath", "Sabbath Summer", 28, "Rest is holy.",
     "Four lighter weeks on rest, silence and care for your soul.",
     "Matthew 11:28-29"),
    ("rooted", "Rooted", 21, "Reset your rhythms.",
     "A back-to-school reset of the basics: the Bible, prayer and your church family.",
     "Colossians 2:6-7"),
    ("golight", "Go Light", 30, "Pray for one. Reach one.",
     "Thirty days of reaching out. Each day you pray for and take one step toward a person who needs Jesus.",
     "Matthew 5:14-16"),
    ("armor", "Armor Up", 14, "Stand firm and walk free.",
     "Two weeks on spiritual warfare and freedom, one piece of the armor of God at a time.",
     "Ephesians 6:10-11"),
    ("overflow", "Overflow", 21, "A thankful heart overflows.",
     "Three weeks of gratitude and generosity, ending on Thanksgiving.",
     "2 Corinthians 9:8"),
    ("advent", "Advent", 24, "Emmanuel, God with us.",
     "Twenty-four days toward Christmas, waiting for the One who came and is coming again.",
     "Matthew 1:23"),
]

# Daily content. Each day: (title, reading, word, prayer, step).
DAYS = {
    "fire": [
        # Week 1: Return to the altar
        ("Keep the fire burning", "Leviticus 6:12-13",
         "God lit the fire on the altar Himself. The priest's job was simple: add wood every morning so it never went out. That is what these 21 days are. God brings the fire. You bring the wood: your time, your hunger, your attention. Fasting is not a diet or a way to earn anything. It is saying no to something good so you can say a bigger yes to God.",
         "Father, I give You these 21 days. Light a fresh fire in me. I don't want a faith that just gets by. I want to burn for You. As I fast, let every hunger turn me back to You. Meet me here every morning. In Jesus' name, amen.",
         "Pick your fast for the 21 days and set a daily time to meet with God."),
        ("First things first", "Matthew 6:33",
         "Whatever gets your first minutes usually gets your heart. For a lot of us it is the phone. Jesus says seek the kingdom first, and the rest gets added. Not seek it eventually, or once everything else is handled. First. Starting the day with God is not a rule to keep. It is how love shows up.",
         "Jesus, You are first in my life. Not my phone, not my plans, not my fears. Tomorrow when I wake up, let my first thought be of You. Teach me to seek Your kingdom before anything else, and trust You to take care of the rest. Amen.",
         "Tomorrow, give God your first 15 minutes before you look at your phone."),
        ("Search me", "Psalm 139:23-24",
         "David invites God to look at everything. Not just the parts he is proud of. A fast clears out the noise, and things come up: attitudes, habits, hurts we have been carrying. That is not God shaming you. It is God healing you. He only shows you what He is ready to set free.",
         "God, search me and know my heart. Show me anything in me that grieves You. I don't want to hide from You. Whatever You show me, I bring it into the light. Wash me, and lead me in the way everlasting. Amen.",
         "Ask God what He wants to clean out. Write it down, confess it, and let it go."),
        ("Return to Me", "Joel 2:12-13",
         "God doesn't want torn clothes. He wants a torn-open heart. The point of the fast is not going without food. The point is coming back to Him. And look at who you are coming back to: gracious, compassionate, slow to anger, full of love. He is not waiting to punish you. He is waiting to run to you.",
         "Lord, I return to You with my whole heart. Not just with my habits, with my heart. Thank You that You are gracious and full of love. Break anything hard in me. When I feel hungry today, let it remind me how much I need You. Amen.",
         "Every time hunger hits today, stop and pray for one minute."),
        ("Not by bread alone", "Matthew 4:1-4",
         "Jesus fasted forty days before His ministry began. When the enemy came, Jesus didn't argue or try harder. He answered with the Word. Your body needs bread, but your spirit lives on every word that comes from God's mouth. When you feel the pull today, feed your spirit.",
         "Jesus, You are the Bread of Life. Fill me with Your Word the way food fills my body. When I am tempted, put Scripture in my mouth the way You did. Make me hungrier for You than for anything else. Amen.",
         "Replace one meal or one scroll session with reading the Word."),
        ("A clean heart", "Psalm 51:10-12",
         "Unforgiveness is like trying to keep a fire going with wet wood. It smothers everything. David asks God for a clean heart and a steadfast spirit. Often the person we need to release is the thing standing between us and the joy of our salvation. Forgiving them does not say what they did was fine. It says God is the judge, not you.",
         "Create in me a clean heart, O God. I choose to forgive the people who hurt me. I release them to You by name. Take the bitterness out of me and give me back the joy of my salvation. Amen.",
         "Say the name of someone you need to forgive, and release them to God out loud."),
        ("Draw near", "James 4:8",
         "One week in. Today is less about doing and more about being with Him. God makes a promise: come near to Me and I will come near to you. You don't have to perform. Just come. Put on worship, close the door, and let Him meet you.",
         "Father, I draw near to You right now. Thank You for coming near to me. I don't need anything else from You today. I just want You. Fill this room with Your presence. Amen.",
         "Spend 20 minutes in worship with no list and no agenda."),
        # Week 2: Fire from heaven
        ("The promise of the Father", "Acts 1:4-5, 8",
         "Before Jesus left, He told the disciples not to start anything yet. Wait for the gift the Father promised. The baptism in the Holy Spirit is not extra credit for super Christians. It is power to be His witness, and Jesus told every one of His followers to receive it. This week, ask.",
         "Father, Jesus told me to wait for Your promise, and I want everything You have for me. Baptize me in Your Holy Spirit. Fill me with power to be Your witness. I don't want to live this life on my own strength. Amen.",
         "Tell God plainly: \"I want to be filled with Your Spirit.\""),
        ("Tongues of fire", "Acts 2:1-4",
         "They were together, they were praying, and suddenly the fire fell. A sound like wind, tongues like fire, and every one of them was filled and began to speak in other tongues as the Spirit gave them. Notice it says all of them. Not the leaders. All. This is the same Spirit, and the same promise, for you today.",
         "Holy Spirit, fall on me the way You fell on them. Fill me to overflowing. I open my mouth and my heart to You. Give me a new language of prayer and a new boldness. I receive Your fire. Amen.",
         "Find a quiet place, ask to be filled, and give the Spirit room to move. Don't rush."),
        ("How much more", "Luke 11:9-13",
         "Ask, seek, knock, and keep doing it. Jesus says that even imperfect parents give good gifts, so how much more will your Father give the Holy Spirit to those who ask Him? You don't have to be afraid of getting something fake. Ask your Father for a fish and He will not hand you a snake.",
         "Father, I'm asking, I'm seeking, I'm knocking. I trust You as a good Father. You won't give me anything false. Give me Your Holy Spirit in fullness. I will keep asking until I know I've received. Amen.",
         "Keep asking today. Pray for the Holy Spirit morning, noon and night."),
        ("Rivers of living water", "John 7:37-39",
         "Jesus stood up and shouted it: if anyone is thirsty, let him come to Me and drink. The Spirit is not a trickle meant to keep you alive. He is a river meant to flow out of you to the people around you. Your hunger this month is a thirst, and Jesus says He will satisfy it.",
         "Jesus, I'm thirsty. I come to You and drink. Let rivers of living water flow out of me, to my family, my friends, my school and my work. Don't let me be a dry place. Amen.",
         "Pray for ten minutes with no list. Just receive."),
        ("Don't put out the fire", "1 Thessalonians 5:16-19",
         "You can put out a fire by smothering it, or just by forgetting to feed it. Paul says rejoice always, pray without ceasing, give thanks in everything, and don't extinguish the Spirit. Prayer without ceasing is not a 24-hour prayer meeting. It is staying in conversation with God all day long.",
         "Holy Spirit, I don't want to put out Your fire. Teach me to pray without ceasing, to talk with You all day, and to give thanks in every situation. Keep the fire in me burning bright. Amen.",
         "Set three alarms today. When each one goes off, pray for one minute."),
        ("Not by might", "Zechariah 4:6",
         "Some things will not change through effort. God told Zerubbabel the temple would be finished not by might, nor by power, but by My Spirit. What is the mountain in your life you can't move? Stop pushing on it in your own strength and hand it to the One who can.",
         "Lord, I can't fix this on my own, and I'm done trying. Not by my might, not by my power, but by Your Spirit. I hand You this mountain. Do what only You can do. Amen.",
         "Name the thing you can't fix, and give it to God out loud."),
        ("The place was shaken", "Acts 4:29-31",
         "When the early church was threatened, they didn't pray for safety. They prayed for boldness. And the place they met in was shaken, and they were all filled with the Holy Spirit again. Being filled is not a one-time thing. Pray together, and ask God to fill you again.",
         "Lord, give me boldness to speak Your word. Stretch out Your hand to heal, and do signs and wonders through the name of Jesus. Shake my life the way You shook that room. Fill me again today. Amen.",
         "Pray with someone else today. Call or text a friend and pray together."),
        # Week 3: Carry the fire
        ("Write the vision", "Habakkuk 2:2-3",
         "God told Habakkuk to write the vision down and make it plain. A vision you can't remember will not carry you through a hard month. What has God been saying to you in this fast? It might not happen quickly, but He says it will surely come. Write it down so you can run with it.",
         "God, what do You want for my life this year? Show me, and help me write it plainly. I trust Your timing. Even if it waits, I will wait for it, because You are faithful. Amen.",
         "Write down three things you believe God is calling you to this year."),
        ("Ask for the harvest", "Matthew 9:37-38",
         "Jesus looked at the crowds and had compassion on them. Then He told His disciples what to do about it: pray for workers. The fire God is putting in you is not only for you. Somebody near you needs Jesus, and God wants to send you.",
         "Lord of the harvest, send workers into Your field. Send me. Give me Your compassion for the people around me who are far from You. Open their hearts, and open my mouth. Amen.",
         "Add three people who need Jesus to your prayer list."),
        ("Mountain-moving faith", "Mark 11:22-24",
         "Jesus told His disciples to speak to the mountain. Faith is not pretending the problem isn't there. It is believing God is bigger than it, and saying so. Pray, believe you have received it, and it will be yours.",
         "Father, I have faith in You. I speak to this mountain in Jesus' name and tell it to move. I believe I have received what I'm asking for. I won't doubt in my heart. Amen.",
         "Pray out loud over the biggest mountain in your life."),
        ("Healing hands", "James 5:14-16",
         "Healing did not stop with the apostles. James tells ordinary believers to pray for the sick, and says the prayer of faith will restore them. You don't need to feel powerful. You need to be willing. The power is His.",
         "Jesus, You are the Healer, the same yesterday, today and forever. Use my hands and my prayers to bring Your healing. Give me faith to pray for the sick and courage to offer. Amen.",
         "Offer to pray for someone who is sick or hurting, today if you can."),
        ("We cannot stop speaking", "Acts 4:13, 20",
         "The religious leaders noticed something about Peter and John: they were ordinary, untrained men, and they had been with Jesus. That is all it takes. They said, \"We cannot stop speaking about what we have seen and heard.\" What has God done in you these past weeks? Tell someone.",
         "Jesus, let people see that I've been with You. I can't keep quiet about what You've done for me. Give me the right words and the right moment today to tell someone. Amen.",
         "Tell one person what God has done in you this month."),
        ("A living sacrifice", "Romans 12:1-2",
         "The fast is almost over, but the altar stays. Paul calls us to offer our whole selves as living sacrifices, every day. What did God start in you these three weeks? Don't let it end on day 21. Decide which new rhythm you are keeping.",
         "Father, I offer You my whole life as a living sacrifice. Renew my mind. Don't let me go back to who I was before this fast. Help me keep the rhythms You started in me. Amen.",
         "Choose one habit from these 21 days that you will keep all year."),
        ("Fan it into flame", "2 Timothy 1:6-7",
         "Paul reminds Timothy to fan into flame the gift of God that is in him. Fire needs to be stirred, or it slowly dies down. You finished 21 days. That fire is not meant to fade in February. God did not give you a spirit of fear, but of power, love and self-control. Go burn bright this year.",
         "Father, thank You for these 21 days. Thank You for every answer, every tear and every moment in Your presence. I fan into flame the gift You put in me. Let this fire burn all year long. Amen.",
         "Break your fast gently, celebrate what God did, and share your story with someone."),
    ],
}

FASTS = [
    ("Daniel fast", "Fruit, vegetables, whole grains, beans, nuts and water. No meat, sweets, bread or caffeine.", "Daniel 10:2-3"),
    ("Partial fast", "Skip one or two meals a day, or eat only from sunrise to mid-afternoon. Use the meal time to pray.", "Matthew 6:16-18"),
    ("Media fast", "Cut social media, streaming or games for the 21 days. Give that time to God.", "Psalm 46:10"),
]
FAST_NOTE = "Pick what fits your health. If you are pregnant, diabetic, on medication or have a history of eating disorders, talk to a doctor first, or choose a media fast."


def verse(verses, ref):
    book_ch, _, rest = ref.rpartition(":")
    parts = []
    for p in rest.split(","):  # "Acts 4:13, 20": each piece on its own, joined with an ellipsis
        t = tidy(" ".join(v["t"] for v in passage(verses, f"{book_ch}:{p.strip()}")))
        if "”" in t and ("“" not in t or t.index("”") < t.index("“")):  # starts inside a quote: open it
            t = "“" + t
        parts.append(t)
    return {"ref": ref.replace("-", "–"), "text": " … ".join(parts).replace("… …", "…")}


def main(src):
    verses = load(src)
    seasons = []
    for sid, title, length, promise, about, ref in SEASONS:
        days = []
        for i, (dt, reading, word, prayer, step) in enumerate(DAYS.get(sid, []), 1):
            days.append({"n": i, "title": dt, "reading": verse(verses, reading), "word": word, "prayer": prayer, "step": step})
        assert not days or len(days) == length, (sid, len(days), length)
        seasons.append({"id": sid, "title": title, "length": length, "promise": promise, "about": about, "verse": verse(verses, ref), "days": days})
    fasts = [{"name": n, "how": h, "verse": verse(verses, r)} for n, h, r in FASTS]
    out = {"translation": TRANSLATION, "seasons": seasons, "fasts": fasts, "fastNote": FAST_NOTE}
    dest = ROOT / "src/content/seasons.json"
    dest.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(dest, dest.stat().st_size, "bytes")


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "/tmp/bsb.txt")

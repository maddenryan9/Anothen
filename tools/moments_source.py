# Daily 60-second moments: a verse, a one-line prayer and one question.
# Verse text is filled in from the World English Bible (public domain) by build_moments.py.
# Format: (stage, reference, prayer, question). Reference: "Book chapter:verse" or "Book chapter:v1-v2".

MOMENTS = [
    # The Garden: new life, identity, grace, the Spirit
    ("rooted", "2 Corinthians 5:17", "Jesus, thank You that the old me is gone and I am brand new in You.", "What old label is God asking you to drop today?"),
    ("rooted", "Galatians 2:20", "Christ, live Your life through me today.", "Where do you need Christ's strength instead of your own today?"),
    ("rooted", "Romans 8:1", "Father, thank You that I stand before You with no condemnation.", "What would you do differently today if you really believed you're forgiven?"),
    ("rooted", "John 1:12", "Abba, thank You that I am Your child.", "How does being God's child change the way you see today?"),
    ("rooted", "Ephesians 2:8-9", "Thank You, Jesus, that grace is a gift I receive, not a wage I earn.", "Where are you still trying to earn God's love?"),
    ("rooted", "1 John 1:9", "Lord, I bring You everything. Wash me clean again.", "Is there anything you need to bring into the light today?"),
    ("rooted", "Romans 8:15", "Abba, Father, I come to You with no fear.", "What is one thing you want to tell your Father today?"),
    ("rooted", "Acts 1:8", "Holy Spirit, fill me and give me power to be a witness today.", "Who could you show the love of Jesus to today?"),
    ("rooted", "Luke 11:13", "Father, I ask for more of Your Holy Spirit.", "Where do you need the Holy Spirit's help today?"),
    ("rooted", "Colossians 1:27", "Christ in me, You are my hope of glory.", "How does knowing Christ lives in you change how you face today?"),
    ("rooted", "Isaiah 53:5", "Jesus, thank You for every wound You carried for me.", "What did Jesus carry for you that you can stop carrying today?"),
    ("rooted", "John 3:3", "Thank You, Father, that I have been born from above.", "What new thing has God started in you this week?"),

    # The Vineyard: daily habits, prayer, the Word, church family
    ("growing", "John 15:5", "Jesus, I stay connected to You today. Bear fruit through me.", "What helps you stay connected to Jesus during a busy day?"),
    ("growing", "Psalm 119:105", "Lord, light up my next step with Your Word.", "What step do you need God's light on today?"),
    ("growing", "Matthew 4:4", "Father, feed me with Your Word today.", "What will you read from the Bible today?"),
    ("growing", "Philippians 4:6-7", "Lord, I trade my worry for Your peace.", "What worry can you turn into a prayer right now?"),
    ("growing", "Matthew 6:6", "Father, meet me in the quiet place today.", "When and where will you meet with God today?"),
    ("growing", "Hebrews 10:24-25", "Lord, help me encourage someone in my church family today.", "Who in your church could you encourage this week?"),
    ("growing", "Acts 2:42", "Jesus, make me devoted to Your Word, Your people and prayer.", "Which of these is hardest for you right now: the Word, fellowship or prayer?"),
    ("growing", "Joshua 1:8", "Lord, let Your Word be on my mind all day.", "Which verse will you carry with you today?"),
    ("growing", "1 Thessalonians 5:16-18", "Father, I choose joy and thanks in everything today.", "What are three things you can thank God for right now?"),
    ("growing", "John 13:35", "Jesus, let people see You in how I love.", "How can you show love to someone hard to love today?"),
    ("growing", "Psalm 100:4", "Lord, I enter Your gates with thanksgiving.", "What song or words of praise can you give God today?"),
    ("growing", "2 Corinthians 9:7", "Father, make me a cheerful giver.", "What could you give away today: time, money or kindness?"),

    # The Mountain: freedom, authority, faith, the Spirit's leading
    ("established", "John 8:36", "Jesus, thank You that I am free indeed.", "What is God setting you free from in this season?"),
    ("established", "Romans 12:2", "Holy Spirit, renew my mind today.", "What thought do you need to replace with God's truth today?"),
    ("established", "Ephesians 2:6", "Father, thank You that I am seated with Christ.", "What problem looks smaller from where you sit with Christ?"),
    ("established", "Mark 11:23", "Lord, give me faith that speaks to mountains.", "What mountain are you speaking to in Jesus' name?"),
    ("established", "Romans 8:14", "Holy Spirit, lead me today and I will follow.", "Did you sense a nudge from the Holy Spirit today? What was it?"),
    ("established", "2 Corinthians 10:5", "Jesus, I take every thought captive to You.", "Which thought will you take captive today?"),
    ("established", "Ephesians 6:10-11", "Lord, I put on Your armor and stand strong.", "Which piece of God's armor do you need most today?"),
    ("established", "Psalm 119:9", "Lord, keep my way pure by Your Word.", "What guardrail will help you stay pure this week?"),
    ("established", "1 Peter 4:10", "Father, help me use my gifts to serve others.", "What gift has God given you that you could use this week?"),
    ("established", "Hebrews 11:6", "Lord, I believe You reward those who seek You.", "What are you trusting God for right now?"),
    ("established", "Isaiah 40:31", "Lord, I wait on You. Renew my strength.", "Where are you tired, and how can you wait on God there?"),
    ("established", "2 Timothy 1:7", "Father, I receive power, love and a sound mind.", "What fear can you face with God's power today?"),

    # The Road: sharing Jesus, healing, making disciples
    ("multiplying", "Matthew 5:16", "Jesus, let my light shine so people see You.", "Who will see your light today?"),
    ("sent", "Romans 1:16", "Lord, I am not ashamed of the gospel.", "Who could you share a piece of your story with this week?"),
    ("sent", "Matthew 10:8", "Jesus, You gave freely to me, so I will give freely today.", "Who could you offer to pray for today?"),
    ("sent", "1 Peter 3:15", "Lord, make me ready to share the hope I have.", "How would you explain your hope in one sentence?"),
    ("multiplying", "2 Timothy 2:2", "Father, show me who to pour into.", "Who is one step behind you that you could walk with?"),
    ("multiplying", "Matthew 9:37-38", "Lord of the harvest, send workers, and send me.", "Who are three people you are praying will meet Jesus?"),
    ("sent", "James 5:16", "Lord, I pray with faith for the sick around me.", "Who needs healing prayer this week?"),
    ("sent", "Matthew 28:19-20", "Jesus, thank You that You are with me as I go.", "Where is one place God is sending you this week?"),
    ("sent", "Acts 4:31", "Holy Spirit, fill me with boldness today.", "What would you do today if you were not afraid?"),
    ("sent", "Colossians 4:5-6", "Lord, season my words with grace.", "Who do you need to speak to with extra grace today?"),
    ("sent", "John 4:35", "Lord, open my eyes to the harvest around me.", "Who did God put in your path this week?"),
    ("multiplying", "1 Thessalonians 2:8", "Father, help me share my life, not just my words.", "Who could you invite into your life this week?"),
]

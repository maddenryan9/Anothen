import data from './tools.json';

// Verses for the gospel slides (tools/build_tools.py, BSB).
type ToolsFile = {
  gospel: Record<GospelVerseKey, { ref: string; text: string }>;
  declarations: { group: string; say: string; ref: string; text: string }[];
};
type GospelVerseKey = 'loved' | 'broken' | 'cost' | 'rescued' | 'risen' | 'gift' | 'respond' | 'new' | 'next';
const D = data as unknown as ToolsFile;

export type Scene = 'loved' | 'broken' | 'rescued' | 'risen' | 'gift' | 'respond' | 'pray' | 'new';
export type GospelSlide = { scene: Scene; kicker: string; title: string; body: string; verse?: { ref: string; text: string }; color: string; rgb: string };

const v = (k: GospelVerseKey) => {
  const t = D.gospel[k];
  // Quotes inside a verse become single quotes, since the verse is shown inside double quotes.
  const text = t.text.replace(/“/g, '‘').replace(/”/g, '’');
  return { ref: t.ref, text: text[0].toUpperCase() + text.slice(1) };
};

// The gospel in seven swipes, then a welcome for anyone who says yes.
export const GOSPEL: GospelSlide[] = [
  { scene: 'loved', kicker: 'Loved', title: 'God made you, and He loves you.', body: 'You are not an accident. God made you on purpose, to know Him and be loved by Him.', verse: v('loved'), color: '#ffd27a', rgb: '255,210,122' },
  { scene: 'broken', kicker: 'Separated', title: 'But sin broke the connection.', body: 'We have all gone our own way. Sin cuts us off from God, and no amount of trying can close the gap.', verse: v('broken'), color: '#ff6b81', rgb: '255,107,129' },
  { scene: 'rescued', kicker: 'Rescued', title: 'Jesus came to bridge the gap.', body: 'Jesus, God’s Son, lived the life we couldn’t and died on the cross in our place, taking the punishment for our sin.', verse: v('rescued'), color: '#c6ff3a', rgb: '198,255,58' },
  { scene: 'risen', kicker: 'Risen', title: 'And He rose again.', body: 'Three days later Jesus walked out of the grave. He beat sin and death, and He is alive right now.', verse: v('risen'), color: '#ffe9a8', rgb: '255,233,168' },
  { scene: 'gift', kicker: 'Free', title: 'It’s a gift. You can’t earn it.', body: 'Forgiveness and eternal life are not a reward for being good. They are a gift you receive by faith.', verse: v('cost'), color: '#7df9ff', rgb: '125,249,255' },
  { scene: 'respond', kicker: 'Your move', title: 'Will you say yes to Jesus?', body: 'Turn from your old way. Believe He died and rose for you. Make Him the Lord of your life.', verse: v('respond'), color: '#a8ff3e', rgb: '168,255,62' },
  { scene: 'pray', kicker: 'Pray', title: 'Pray this from your heart.', body: 'Jesus, I know I have sinned and I can’t save myself. I believe You are the Son of God, that You died on the cross for my sins and rose from the dead. Right now I turn from my old way and give You my life. Forgive me and make me new. Come into my life, fill me with Your Holy Spirit, and be my Lord and Savior. Thank You for loving me and making me Your child. In Jesus’ name, amen.', color: '#ffb347', rgb: '255,179,71' },
];

export const WELCOME: GospelSlide = {
  scene: 'new', kicker: 'Born from above', title: 'Welcome to the family.', body: 'Heaven is celebrating. You are forgiven, you are God’s child, and the old you is gone.', verse: v('new'), color: '#c6ff3a', rgb: '198,255,58',
};
export const NEXT_VERSE = v('next');
export const NEXT_STEPS = [
  { icon: '💧', title: 'Get baptized in water', body: 'Show the world the old you is buried and the new you is alive.' },
  { icon: '🔥', title: 'Be filled with the Holy Spirit', body: 'Ask Jesus to baptize you in His Spirit. The promise is for you.' },
  { icon: '📣', title: 'Tell someone today', body: 'Text a friend: “I just gave my life to Jesus.”' },
];

// Who I am in Christ: first-person declarations, each with its verse (tools/build_tools.py).
export type Declaration = { group: string; say: string; ref: string; text: string };
export const DECLARATIONS: Declaration[] = D.declarations.map((d) => {
  const text = d.text.replace(/“/g, '‘').replace(/”/g, '’');
  return { ...d, text: text[0].toUpperCase() + text.slice(1) };
});
export const DECLARATION_GROUPS: { id: string; label: string; color: string }[] = [
  { id: 'New', label: 'Made new', color: '#c6ff3a' },
  { id: 'Forgiven', label: 'Forgiven', color: '#7df9ff' },
  { id: 'Loved', label: 'Loved', color: '#ffd27a' },
  { id: 'Empowered', label: 'Empowered', color: '#ff9f43' },
  { id: 'Secure', label: 'Secure', color: '#b18cff' },
  { id: 'Sent', label: 'Sent', color: '#7dffa8' },
];

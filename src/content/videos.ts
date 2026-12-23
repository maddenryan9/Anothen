// Lesson videos are hosted on Cloudflare Stream.
// After uploading a video, paste its Stream video id next to the lesson id below.
// The customer code is the xxxx in customer-xxxx.cloudflarestream.com. It is public
// (it appears in every video URL), so Ryan's code is the default here;
// EXPO_PUBLIC_CF_STREAM_CUSTOMER_CODE overrides it.
const CUSTOMER_CODE = process.env.EXPO_PUBLIC_CF_STREAM_CUSTOMER_CODE || 'yasmvxycgc9209cv';
export const VIDEO_IDS: Record<string, string | null> = {
  'made-new': '4edec6cfeca9306c93344c0bf4264133',
  'the-exchange': '9ef4d2510ce98806b9e116bdbc6c84dd',
  adopted: '474015f9b0b42ac9e47509a466482d97',
  'turn-around': 'be13f67be8d48bd51744951470dc4dec',
  'fire-power': '1a01276160f9ba28a68f5cc7a6864336',
  'daily-bread': '1b2f8fa5418ac3be74269d54fcb0f010',
  // Seasons: one short video per day, keyed "<season>-<day>", e.g. 'fire-1' for 21 Days of Fire day 1.
  'fire-1': null,
};

// Video lengths in seconds, used for the lesson time on Today. Add one with each new id.
export const VIDEO_SECONDS: Record<string, number> = {
  'made-new': 282,
  'the-exchange': 237,
  adopted: 243,
  'turn-around': 254,
  'fire-power': 218,
  'daily-bread': 240,
};

function streamBase(lessonId: string): string | null {
  const id = VIDEO_IDS[lessonId];
  if (!id || !CUSTOMER_CODE) return null;
  return `https://customer-${CUSTOMER_CODE}.cloudflarestream.com/${id}`;
}

// HLS stream, for the native iOS/Android player.
export function videoUrl(lessonId: string): string | null {
  const base = streamBase(lessonId);
  return base ? `${base}/manifest/video.m3u8` : null;
}

// Stream's hosted player. Used on web, where Chrome and Firefox can't play
// HLS in a plain <video> tag.
// autoplay is used after the person taps the thumbnail (a tap allows sound).
export function videoEmbedUrl(lessonId: string, autoplay = false): string | null {
  const base = streamBase(lessonId);
  return base ? `${base}/iframe?preload=metadata${autoplay ? '&autoplay=true' : ''}` : null;
}

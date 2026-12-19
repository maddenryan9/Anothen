// Lesson videos are hosted on Cloudflare Stream.
// After uploading a video, paste its Stream video id next to the lesson id below.
// Also set EXPO_PUBLIC_CF_STREAM_CUSTOMER_CODE in your .env (the "customer-xxxx" part
// of your Stream URLs, without "customer-").
export const VIDEO_IDS: Record<string, string | null> = {
  'made-new': null,
  'the-exchange': null,
  adopted: null,
  'turn-around': null,
  'fire-power': null,
};

function streamBase(lessonId: string): string | null {
  const id = VIDEO_IDS[lessonId];
  const code = process.env.EXPO_PUBLIC_CF_STREAM_CUSTOMER_CODE;
  if (!id || !code) return null;
  return `https://customer-${code}.cloudflarestream.com/${id}`;
}

// HLS stream, for the native iOS/Android player.
export function videoUrl(lessonId: string): string | null {
  const base = streamBase(lessonId);
  return base ? `${base}/manifest/video.m3u8` : null;
}

// Stream's hosted player. Used on web, where Chrome and Firefox can't play
// HLS in a plain <video> tag.
export function videoEmbedUrl(lessonId: string): string | null {
  const base = streamBase(lessonId);
  return base ? `${base}/iframe?preload=metadata` : null;
}

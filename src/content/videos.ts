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

export function videoUrl(lessonId: string): string | null {
  const id = VIDEO_IDS[lessonId];
  const code = process.env.EXPO_PUBLIC_CF_STREAM_CUSTOMER_CODE;
  if (!id || !code) return null;
  return `https://customer-${code}.cloudflarestream.com/${id}/manifest/video.m3u8`;
}

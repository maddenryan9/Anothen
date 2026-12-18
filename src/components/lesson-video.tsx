import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Text, View } from 'react-native';

import { videoUrl } from '@/content/videos';
import { Logo } from '@/components/logo';
import { C, F } from '@/lib/theme';

// 9:16 lesson video. Plays from Cloudflare Stream once a video id is set in
// src/content/videos.ts; until then shows a placeholder card.
export function LessonVideo({ lessonId, hook, color, maxHeight = 520 }: { lessonId: string; hook: string; color: string; maxHeight?: number }) {
  const url = videoUrl(lessonId);
  const width = Math.min(maxHeight * (9 / 16), 360);
  return (
    <View style={{ width, aspectRatio: 9 / 16, alignSelf: 'center', borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
      {url ? <Player url={url} /> : (
        <LinearGradient colors={[`${color}33`, '#02060c', '#000']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
          <Logo size={64} />
          <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 20, textAlign: 'center' }}>{hook.replace(/^"|"\.?$/g, '').replace(/\.?"$/, '')}</Text>
          <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 14, textAlign: 'center' }}>Video coming soon</Text>
        </LinearGradient>
      )}
    </View>
  );
}

function Player({ url }: { url: string }) {
  const player = useVideoPlayer(url, (p) => { p.loop = false; });
  return <VideoView player={player} style={{ flex: 1 }} contentFit="cover" nativeControls allowsPictureInPicture />;
}

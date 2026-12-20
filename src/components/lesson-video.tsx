import { LinearGradient } from 'expo-linear-gradient';
import { useVideoPlayer, VideoView } from 'expo-video';
import { createElement, useState } from 'react';
import { Image, Platform, Pressable, Text, View } from 'react-native';

import { THUMBNAILS } from '@/content/thumbnails';
import { videoEmbedUrl, videoUrl } from '@/content/videos';
import { Logo } from '@/components/logo';
import { C, F } from '@/lib/theme';

// 9:16 lesson video. Plays from Cloudflare Stream once a video id is set in
// src/content/videos.ts; until then shows a placeholder card.
export function LessonVideo({ lessonId, hook, color, maxHeight = 520 }: { lessonId: string; hook: string; color: string; maxHeight?: number }) {
  const url = videoUrl(lessonId);
  const width = Math.min(maxHeight * (9 / 16), 360);
  const thumb = THUMBNAILS[lessonId];
  const [started, setStarted] = useState(false);
  return (
    <View style={{ width, aspectRatio: 9 / 16, alignSelf: 'center', borderRadius: 24, overflow: 'hidden', borderWidth: 1, borderColor: C.line }}>
      {url && thumb && !started ? (
        <Pressable onPress={() => setStarted(true)} accessibilityRole="button" accessibilityLabel="Play lesson video" style={{ flex: 1 }}>
          <Image source={thumb} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
          <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
            <LinearGradient colors={['#f2ff3d', '#5cf77a']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center' }}>
              <View style={{ marginLeft: 6, width: 0, height: 0, borderTopWidth: 15, borderBottomWidth: 15, borderLeftWidth: 24, borderTopColor: 'transparent', borderBottomColor: 'transparent', borderLeftColor: '#02060c' }} />
            </LinearGradient>
          </View>
        </Pressable>
      ) : url ? (Platform.OS === 'web' ? <WebPlayer src={videoEmbedUrl(lessonId, started)!} /> : <Player url={url} autoplay={started} />) : (
        <LinearGradient colors={[`${color}33`, '#02060c', '#000']} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16 }}>
          <Logo size={64} />
          <Text style={{ fontFamily: F.display, color: C.ink, fontSize: 20, textAlign: 'center' }}>{hook.replace(/^"|"\.?$/g, '').replace(/\.?"$/, '')}</Text>
          <Text style={{ fontFamily: F.body, color: C.mute, fontSize: 14, textAlign: 'center' }}>Video coming soon</Text>
        </LinearGradient>
      )}
    </View>
  );
}

function Player({ url, autoplay }: { url: string; autoplay: boolean }) {
  const player = useVideoPlayer(url, (p) => { p.loop = false; if (autoplay) p.play(); });
  return <VideoView player={player} style={{ flex: 1 }} contentFit="cover" nativeControls allowsPictureInPicture />;
}

// Web: Cloudflare Stream's own player in an iframe (plays HLS in every browser).
function WebPlayer({ src }: { src: string }) {
  return createElement('iframe', {
    src,
    title: 'Lesson video',
    allow: 'accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen',
    allowFullScreen: true,
    style: { border: 'none', width: '100%', height: '100%' },
  });
}

import makeQR from 'qrcode-generator';
import { useMemo } from 'react';
import { Platform, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

const QUIET = 4; // blank squares around the code, which scanners need

function build(text: string) {
  const qr = makeQR(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x + QUIET} ${y + QUIET}h1v1h-1z`;
  return { d, size: n + QUIET * 2 };
}

/** A QR code, dark on white so any phone camera can read it. */
export function QR({ text, size = 240, label }: { text: string; size?: number; label: string }) {
  const q = useMemo(() => build(text), [text]);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ backgroundColor: '#fff', borderRadius: 18, overflow: 'hidden', width: size, height: size }}>
      <Svg width={size} height={size} viewBox={`0 0 ${q.size} ${q.size}`}><Path d={q.d} fill="#010206" /></Svg>
    </View>
  );
}

export const canSaveQR = Platform.OS === 'web';

/** Web only: downloads a large, sharp picture of the code for a slide or a bulletin. */
export function saveQR(text: string, filename: string) {
  const q = build(text);
  const px = Math.floor(2000 / q.size);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = q.size * px;
  const g = canvas.getContext('2d');
  if (!g) return;
  g.fillStyle = '#fff';
  g.fillRect(0, 0, canvas.width, canvas.height);
  g.scale(px, px);
  g.fillStyle = '#010206';
  g.fill(new Path2D(q.d));
  const a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = filename;
  a.click();
}

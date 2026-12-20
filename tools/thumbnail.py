"""Make a 1080x1920 lesson video thumbnail: a frame of the video with the
lesson title in the Anothen neon yellow-to-green gradient.

  python3 tools/thumbnail.py VIDEO.mp4 made-new --at 15

Needs ffmpeg and Pillow. Writes assets/thumbnails/<lesson-id>.jpg.
Pick --at (seconds) on a frame with no burned-in captions.
"""
import argparse, json, os, subprocess, tempfile
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, 'node_modules', '@expo-google-fonts')
W, H = 1080, 1920
STOPS = [(0.0, (0xf2, 0xff, 0x3d)), (0.5, (0xa8, 0xff, 0x3e)), (1.0, (0x22, 0xf5, 0x9a))]
STAGES = [('Garden', 5), ('Vineyard', 12), ('Ridge', 22), ('Summit', 24), ('Beacon', 25)]


def font(name, size):
    weight, = [d for d in os.listdir(os.path.join(FONTS, name.split('_')[0].lower())) if d == name.split('_', 1)[1]]
    return ImageFont.truetype(os.path.join(FONTS, name.split('_')[0].lower(), weight, f'{name}.ttf'), size)


def grad(t):
    for (a, ca), (b, cb) in zip(STOPS, STOPS[1:]):
        if t <= b:
            k = (t - a) / (b - a)
            return tuple(round(x + (y - x) * k) for x, y in zip(ca, cb))
    return STOPS[-1][1]


def gradient(w, h):
    g = Image.new('RGB', (w, h))
    px = g.load()
    for x in range(w):
        for y in range(h):
            px[x, y] = grad(min(1, max(0, (x / w) * 0.75 + (y / h) * 0.25)))
    return g


def frame(video, at):
    out = tempfile.mktemp(suffix='.png')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(at), '-i', video, '-frames:v', '1', out], check=True)
    im = Image.open(out).convert('RGB')
    s = max(W / im.width, H / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    l, t = (im.width - W) // 2, (im.height - H) // 2
    return im.crop((l, t, l + W, t + H))


def wrap(draw, text, f, maxw):
    lines, cur = [], ''
    for word in text.split():
        nxt = f'{cur} {word}'.strip()
        if draw.textlength(nxt, font=f) <= maxw or not cur:
            cur = nxt
        else:
            lines.append(cur); cur = word
    return lines + [cur]


def make(video, lesson_id, at, title=None, label=None, out=None, tagline=None):
    lessons = json.load(open(os.path.join(ROOT, 'src', 'content', 'lessons.json')))
    lessons = lessons if isinstance(lessons, list) else lessons.get('lessons') or list(lessons.values())
    num = next(i for i, l in enumerate(lessons, 1) if l['id'] == lesson_id)
    title = (title or lessons[num - 1]['title']).upper()
    stage = next(s for s, last in STAGES if num <= last)
    label = label or f'LESSON {num}  ·  {stage.upper()}'

    img = frame(video, at)
    # darken the lower part so the title reads
    shade = Image.new('L', (W, H), 0)
    sd = ImageDraw.Draw(shade)
    for y in range(H):
        k = max(0, (y - H * 0.45) / (H * 0.55))
        sd.line([(0, y), (W, y)], fill=round(235 * k ** 1.3))
    img = Image.composite(Image.new('RGB', (W, H), (2, 6, 12)), img, shade)

    d = ImageDraw.Draw(img)
    size = 210
    while True:
        tf = font('Sora_800ExtraBold', size)
        lines = wrap(d, title, tf, W - 140)
        if len(lines) <= 3 and all(d.textlength(l, font=tf) <= W - 140 for l in lines):
            break
        size -= 6
    lh = round(size * 1.02)
    block = lh * len(lines)
    y0 = H - (250 if tagline else 170) - block

    mask = Image.new('L', (W, H), 0)
    md = ImageDraw.Draw(mask)
    for i, line in enumerate(lines):
        md.text((70, y0 + i * lh), line, font=tf, fill=255)
    g = gradient(W, H)
    glow = Image.composite(g, Image.new('RGB', (W, H), 0), mask.filter(ImageFilter.GaussianBlur(28)))
    img = Image.blend(img, Image.composite(glow, img, mask.filter(ImageFilter.GaussianBlur(28)).point(lambda v: min(255, v * 2))), 0.55)
    img = Image.composite(g, img, mask)

    d = ImageDraw.Draw(img)
    lf = font('Manrope_800ExtraBold', 40)
    d.text((74, y0 - 78), label, font=lf, fill=(198, 255, 58))
    if tagline:
        d.text((74, H - 200), tagline, font=font('Manrope_600SemiBold', 33), fill=(235, 240, 235))

    mark = os.path.join(ROOT, 'assets', 'brand', 'anothen-mark.png')
    if os.path.exists(mark):
        m = Image.open(mark).convert('RGBA').resize((96, 96), Image.LANCZOS)
        img.paste(m, (70, 90), m)
        d.text((184, 112), 'ANOTHEN', font=font('Sora_700Bold', 44), fill=(255, 255, 255))

    out = out or os.path.join(ROOT, 'assets', 'thumbnails', f'{lesson_id}.jpg')
    os.makedirs(os.path.dirname(out), exist_ok=True)
    img.save(out, quality=88, optimize=True, progressive=True)
    print(out)


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('video'); p.add_argument('lesson_id')
    p.add_argument('--at', type=float, default=15)
    p.add_argument('--title'); p.add_argument('--label'); p.add_argument('--out')
    p.add_argument('--tagline', default='Made new. Now live new.', help='line under the title (empty string for none)')
    a = p.parse_args()
    make(a.video, a.lesson_id, a.at, a.title, a.label, a.out, a.tagline)

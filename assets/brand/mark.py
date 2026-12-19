# Draws the Anothen logo family (Option 1, simplified 2026-12-19):
# a gradient hexagon with a white mountain "A" and a cross cut through it.
#   python3 assets/brand/mark.py  -> writes the SVGs next to this file
import pathlib
HERE = pathlib.Path(__file__).parent
GRAD = ('<linearGradient id="g" x1="0" y1="0" x2="1" y2="1">'
        '<stop offset="0" stop-color="#00e5ff"/><stop offset="1" stop-color="#7b3dff"/></linearGradient>')
HEX = "M256 52 L433 154 V358 L256 460 L79 358 V154 Z"
PEAK = "M256 132 L358 366 H154 Z"
CROSS = "M245 182 H267 V372 H245 Z M206 254 H306 V276 H206 Z"

def mark(color="url(#g)", fg="#fff"):
    return (f'<mask id="m"><rect width="512" height="512" fill="#fff"/><path d="{CROSS}" fill="#000"/></mask>'
            f'<path d="{HEX}" fill="{color}" stroke="{color}" stroke-width="36" stroke-linejoin="round"/>'
            f'<path d="{PEAK}" fill="{fg}" stroke="{fg}" stroke-width="16" stroke-linejoin="round" mask="url(#m)"/>')

def svg(body, w=512, h=512):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<defs>{GRAD}</defs>{body}</svg>\n')

files = {
    "anothen-mark.svg": svg(mark()),
    "anothen-app-icon.svg": svg('<rect width="512" height="512" fill="#05070d"/>'
                                '<g transform="translate(256 256) scale(0.78) translate(-256 -256)">' + mark() + '</g>'),
    # one-color version: white hexagon, mountain and cross knocked out
    "anothen-mark-mono.svg": svg(f'<mask id="k"><rect width="512" height="512" fill="#fff"/>'
                                 f'<path d="{PEAK}" fill="#000" stroke="#000" stroke-width="16" stroke-linejoin="round"/>'
                                 f'<path d="{CROSS}" fill="#fff"/></mask>'
                                 f'<path d="{HEX}" fill="#fff" stroke="#fff" stroke-width="36" stroke-linejoin="round" mask="url(#k)"/>'),
    "android-foreground.svg": svg('<g transform="translate(256 256) scale(0.58) translate(-256 -256)">' + mark() + '</g>'),
    "android-background.svg": svg('<rect width="512" height="512" fill="#05070d"/>'),
    "anothen-lockup.svg": svg('<rect width="1600" height="512" fill="#05070d"/><g transform="translate(40 0)">' + mark() + '</g>'
        '<text x="590" y="292" font-family="Sora" font-weight="800" font-size="150" letter-spacing="16" fill="#eaf6ff">ANOTHEN</text>'
        '<text x="596" y="372" font-family="Literata" font-style="italic" font-size="40" fill="#9fb4c8">Time is running out; are you becoming like Jesus?</text>', 1600, 512),
}
files["android-monochrome.svg"] = svg('<g transform="translate(256 256) scale(0.58) translate(-256 -256)">'
    + files["anothen-mark-mono.svg"].split("</defs>", 1)[1].rsplit("</svg>", 1)[0] + '</g>')
for name, text in files.items():
    (HERE / name).write_text(text)
print(", ".join(files))

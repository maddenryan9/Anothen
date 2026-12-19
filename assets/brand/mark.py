# Draws the Anothen logo family (2026-12-19, Ryan picked the line style, blended):
# one gradient line forms the hexagon, the mountain "A" and the cross. The A's legs
# meet the frame and the cross stem runs down to the bottom corner.
#   python3 assets/brand/mark.py  -> writes the SVGs next to this file
import pathlib
HERE = pathlib.Path(__file__).parent
GRAD = ('<linearGradient id="g" gradientUnits="userSpaceOnUse" x1="70" y1="40" x2="442" y2="472">'
        '<stop offset="0" stop-color="#f2ff3d"/><stop offset="0.5" stop-color="#a8ff3e"/><stop offset="1" stop-color="#22f59a"/></linearGradient>')
HEX = "M256 52 L433 154 V358 L256 460 L79 358 V154 Z"
LEGS = "M152.9 400.6 L256 136 L359.1 400.6"
CROSS = "M256 136 V460 M207 262 H305"
W = 24

# The cross is white so it pops, and its ends fade into the neon where it meets
# the peak, the legs of the A and the bottom corner of the frame.
SNOW = ('<linearGradient id="sv" gradientUnits="userSpaceOnUse" x1="0" y1="136" x2="0" y2="460">'
        '<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.14" stop-color="#fff"/>'
        '<stop offset="0.72" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>'
        '<linearGradient id="sh" gradientUnits="userSpaceOnUse" x1="207" y1="0" x2="305" y2="0">'
        '<stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.18" stop-color="#fff"/>'
        '<stop offset="0.82" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>')

def mark(color="url(#g)"):
    cross = '' if color != "url(#g)" else (
        f'<g fill="none" stroke-width="{W}" stroke-linecap="round">'
        f'<path d="M256 136 V460" stroke="url(#sv)"/><path d="M207 262 H305" stroke="url(#sh)"/>'
        f'<path d="M256 250 V274" stroke="#fff"/></g>')
    cross = ''  # Ryan (2026-12-19): all neon, no white
    return (f'<g fill="none" stroke="{color}" stroke-width="{W}" stroke-linecap="round" stroke-linejoin="round">'
            f'<path d="{HEX}"/><path d="{LEGS}"/><path d="{CROSS}"/></g>' + cross)


def svg(body, w=512, h=512):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<defs>{GRAD}{SNOW}</defs>{body}</svg>\n')

files = {
    "anothen-mark.svg": svg(mark()),
    "anothen-app-icon.svg": svg('<rect width="512" height="512" fill="#05070d"/>'
                                '<g transform="translate(256 256) scale(0.74) translate(-256 -256)">' + mark() + '</g>'),
    "anothen-mark-mono.svg": svg(mark("#fff")),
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

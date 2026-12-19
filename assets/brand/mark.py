# Writes the Anothen logo SVG family.
HEX = "M256 34 L448 145 V367 L256 478 L64 367 V145 Z"
HEX_IN = "M256 62 L424 159 V353 L256 450 L88 353 V159 Z"
# The A is a mountain: outer peak minus an inner cut, so it reads as two legs.
A = "M256 112 L380 396 H318 L256 236 L194 396 H132 Z"
SNOW = "M256 112 L298 208 L276 196 L256 214 L236 196 L214 208 Z"
CROSS = "M245 158 H267 V390 H245 Z M194 244 H318 V266 H194 Z"
STAR = "M256 58 L263 79 L284 86 L263 93 L256 114 L249 93 L228 86 L249 79 Z"

def defs(uid=""):
    return f'''<defs>
  <linearGradient id="rim{uid}" x1="0.1" y1="0" x2="0.9" y2="1">
    <stop offset="0" stop-color="#00f0ff"/><stop offset="0.55" stop-color="#8f3bff"/><stop offset="1" stop-color="#ff2bd6"/>
  </linearGradient>
  <linearGradient id="peak{uid}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#7ef6ff"/><stop offset="0.6" stop-color="#3a7bff"/><stop offset="1" stop-color="#7a3dff"/>
  </linearGradient>
  <linearGradient id="cross{uid}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#ffd27a"/>
  </linearGradient>
  <radialGradient id="beam{uid}" cx="0.5" cy="0.12" r="0.75">
    <stop offset="0" stop-color="#fff1c9" stop-opacity="0.55"/><stop offset="1" stop-color="#fff1c9" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="bg{uid}" cx="0.5" cy="0.35" r="0.8">
    <stop offset="0" stop-color="#0d1a33"/><stop offset="0.6" stop-color="#050814"/><stop offset="1" stop-color="#010206"/>
  </radialGradient>
  <filter id="glow{uid}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="10"/></filter>
  <filter id="soft{uid}" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
</defs>'''

def mark(uid="", glow=True):
    g = []
    g.append(f'<path d="M256 96 L396 420 H116 Z" fill="url(#beam{uid})"/>')
    if glow:
        g.append(f'<path d="{HEX}" fill="none" stroke="url(#rim{uid})" stroke-width="22" stroke-linejoin="round" opacity="0.55" filter="url(#glow{uid})"/>')
    g.append(f'<path d="{HEX}" fill="none" stroke="url(#rim{uid})" stroke-width="12" stroke-linejoin="round"/>')
    g.append(f'<path d="{HEX_IN}" fill="none" stroke="url(#rim{uid})" stroke-width="2.5" stroke-linejoin="round" opacity="0.55"/>')
    if glow:
        g.append(f'<path d="{A}" fill="url(#peak{uid})" opacity="0.6" filter="url(#glow{uid})"/>')
    g.append(f'<path d="{A}" fill="url(#peak{uid})" stroke="#bff9ff" stroke-opacity="0.35" stroke-width="2" stroke-linejoin="round"/>')
    g.append(f'<path d="{SNOW}" fill="#eafcff" opacity="0.92"/>')
    if glow:
        g.append(f'<path d="{CROSS}" fill="#ffd27a" opacity="0.8" filter="url(#soft{uid})"/>')
    g.append(f'<path d="{CROSS}" fill="url(#cross{uid})"/>')
    if glow:
        g.append(f'<circle cx="256" cy="86" r="22" fill="#fff1c9" opacity="0.5" filter="url(#glow{uid})"/>')
    g.append(f'<path d="{STAR}" fill="#fffaf0"/>')
    return "\n".join(g)

def svg(body, size=512, vb="0 0 512 512"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="{vb}">\n{body}\n</svg>\n'

out = {}
out["anothen-mark.svg"] = svg(defs() + mark())
out["anothen-app-icon.svg"] = svg(defs() + '<rect width="512" height="512" fill="url(#bg)"/>' +
    '<g transform="translate(256 262) scale(0.8) translate(-256 -256)">' + mark() + '</g>')
mono = f'''<path d="{HEX}" fill="none" stroke="#fff" stroke-width="14" stroke-linejoin="round"/>
<path d="{A}" fill="#fff"/><path d="{CROSS}" fill="#000"/><path d="{STAR}" fill="#fff"/>'''
out["anothen-mark-mono.svg"] = svg('<g>' + mono.replace('<path d="' + CROSS + '" fill="#000"/>', '') + '</g>' ) 
# mono: cross knocked out of the A using a mask
out["anothen-mark-mono.svg"] = svg(f'''<defs><mask id="m"><rect width="512" height="512" fill="#fff"/><path d="{CROSS}" fill="#000" stroke="#000" stroke-width="16" stroke-linejoin="miter"/></mask></defs>
<path d="{HEX}" fill="none" stroke="#fff" stroke-width="14" stroke-linejoin="round"/>
<path d="{A}" fill="#fff" mask="url(#m)"/><path d="{CROSS}" fill="#fff"/><path d="{STAR}" fill="#fff"/>''')
# horizontal lockup
lock = defs() + '<rect width="1600" height="512" fill="url(#bg)"/>' + '<g transform="translate(40 0)">' + mark() + '</g>' + \
  '<text x="590" y="292" font-family="Sora" font-weight="800" font-size="150" letter-spacing="16" fill="#eaf6ff">ANOTHEN</text>' + \
  '<text x="596" y="372" font-family="Literata" font-style="italic" font-size="40" fill="#9fb4c8">Time is running out; are you becoming like Jesus?</text>'
out["anothen-lockup.svg"] = f'<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="512" viewBox="0 0 1600 512">\n{lock}\n</svg>\n'
import os
for k, v in out.items():
    open(k, "w").write(v)
print(list(out))

# Android adaptive icon layers: the mark inside the 66% safe zone, and the background on its own.
out2 = {
 "android-foreground.svg": svg(defs() + '<g transform="translate(256 260) scale(0.6) translate(-256 -256)">' + mark() + '</g>'),
 "android-background.svg": svg(defs() + '<rect width="512" height="512" fill="url(#bg)"/>'),
 "android-monochrome.svg": svg('<g transform="translate(256 260) scale(0.6) translate(-256 -256)">' + out["anothen-mark-mono.svg"].split("\n",1)[1].rsplit("</svg>",1)[0] + '</g>'),
}
for k, v in out2.items():
    open(k, "w").write(v)

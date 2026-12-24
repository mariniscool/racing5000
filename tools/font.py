"""Make font.js: the letters of the game, drawn like the figures of the speedometer.

    pip install fonttools shapely brotli
    python3 tools/font.py

Every letter is a pen's centre line in a box of 46 high, as in dial.js, in two weights,
upright (for what stands on a slanted button) and slanted 11 degrees.
"""
from base64 import b64encode
from io import BytesIO
from math import tan, radians
from pathlib import Path
import re

from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely import box, unary_union
from shapely.geometry import LineString
from shapely.geometry.polygon import orient

ROOT = Path(__file__).resolve().parent.parent
# T and B are where a line ends at the very top and bottom. 'free' letters may pass those.
ROUND = 'M11 0H17Q28 0 28 11V35Q28 46 17 46H11Q0 46 0 35V11Q0 0 11 0Z'
GLYPHS = {
    '0': (28, ROUND), '1': (28, 'M5 9L17 0V B'),
    '2': (28, 'M0 13V11Q0 0 11 0H17Q28 0 28 11V13Q28 20 22 24L5 35Q0 38.5 0 46H33'),
    '3': (28, 'M-3 0H27L13 18.5H17Q28 18.5 28 29.5V35Q28 46 17 46H11Q0 46 0 35V33'),
    '4': (28, 'M21 B V0H18L0 34H33'),
    '5': (28, 'M30 0H2L1 19.5H17Q28 19.5 28 30.5V35Q28 46 17 46H11Q0 46 0 35V33'),
    '6': (28, 'M23 -8L3 21Q0 25.5 0 31V35Q0 46 11 46H17Q28 46 28 35V31Q28 20 17 20H4'),
    '7': (28, 'M-4 0H27L8 54'),
    '8': (28, 'M11 21Q1.5 21 1.5 12V10Q1.5 0 11 0H17Q26.5 0 26.5 10V12Q26.5 21 17 21H11Q0 21 0 32V35Q0 46 11 46H17Q28 46 28 35V32Q28 21 17 21'),
    '9': (28, 'M5 54L25 25Q28 20.5 28 15V11Q28 0 17 0H11Q0 0 0 11V15Q0 26 11 26H24'),
    'A': (28, 'M0 B V11Q0 0 11 0H17Q28 0 28 11V B M0 29H28'),
    'B': (28, 'M0 21H16Q28 21 28 32V35Q28 46 17 46H0V0H15Q26 0 26 10V11.5Q26 21 16 21'),
    'C': (27, 'M27 14V11Q27 0 16 0H11Q0 0 0 11V35Q0 46 11 46H16Q27 46 27 35V32'),
    'D': (28, 'M0 0H14Q28 0 28 14V32Q28 46 14 46H0Z'),
    'E': (24, 'M28 0H0V46H28M0 22.5H24'), 'F': (23, 'M27 0H0V B M0 24H23'),
    'G': (28, 'M28 13V11Q28 0 17 0H11Q0 0 0 11V35Q0 46 11 46H28V25H15'),
    'H': (28, 'M0 T V B M28 T V B M0 23H28'), 'I': (0, 'M0 T V B'),
    'J': (21, 'M21 T V35Q21 46 10 46H-3'),
    'K': (27, 'M0 T V B M30 -8L3 24M9 17L30 54'), 'L': (22, 'M0 T V46H27'),
    'M': (38, 'M0 B V0H27Q38 0 38 11V B M19 0V34'),
    'N': (28, 'M0 B V0H4L24 46H28V T'), 'O': (28, ROUND),
    'P': (27, 'M0 B V0H16Q27 0 27 11V16Q27 27 16 27H0'),
    'Q': (28, ROUND + 'M16 31L31 55'), 'R': (28, 'M0 B V0H16Q27 0 27 11V16Q27 27 16 27H0M13 27L30 56'),
    'S': (27, 'M27 13V11Q27 0 16 0H11Q0 0 0 10V12Q0 22.5 11 22.5H16Q27 22.5 27 33V35Q27 46 16 46H11Q0 46 0 35V33'),
    'T': (26, 'M-4 0H30M13 0V B'), 'U': (28, 'M0 T V35Q0 46 11 46H17Q28 46 28 35V T'),
    'V': (28, 'M-2 -8L12.5 46H15.5L30 -8'),
    'W': (38, 'M0 T V35Q0 46 11 46H38V T M19 12V46'), 'X': (28, 'M-3 -8L31 54M31 -8L-3 54'),
    'Y': (28, 'M0 T V14Q0 25 11 25H17Q28 25 28 14V T M14 25V B'), 'Z': (27, 'M-4 0H26L1 46H31'),
    '.': (2, 'M1 40V B'), ',': (2, 'M2 40V48L-1 57'), ':': (2, 'M1 7V19M1 34V46'),
    '-': (14, 'M-3 25H17'), '−': (20, 'M-3 25H23'), '–': (20, 'M-3 25H23'), '—': (34, 'M-3 25H37'),
    '+': (24, 'M-3 25H27M12 10V40'), '/': (18, 'M-4 54L22 -8'), '·': (4, 'M2 19V29'),
    '(': (9, 'M12 T Q0 6 0 23Q0 40 12 B'), ')': (9, 'M-3 T Q9 6 9 23Q9 40 -3 B'),
    '$': (27, 'M27 13V11Q27 0 16 0H11Q0 0 0 10V12Q0 22.5 11 22.5H16Q27 22.5 27 33V35Q27 46 16 46H11Q0 46 0 35V33M13.5 -10V3M13.5 43V56'),
    '%': (36, 'M30 -8L6 54M0 T V16M36 30V B'), "'": (0, 'M0 T V13'), '’': (0, 'M0 T V13'), '"': (11, 'M0 T V13M11 T V13'),
    '!': (2, 'M1 T V31M1 40V B'), '?': (26, 'M0 13V11Q0 0 11 0H15Q26 0 26 11V13Q26 21 13 24V31M13 40V B'),
    '×': (22, 'M0 13L22 35M22 13L0 35'), '✕': (26, 'M0 10L26 36M26 10L0 36'), '✓': (30, 'M-1 22L11 37L32 6'),
    '&': (32, 'M33 25Q30 46 13 46Q0 46 0 34Q0 27 8 23L14 20Q21 16 21 9Q21 0 13 0Q5 0 5 9Q5 14 9 19L34 50'),
    '#': (28, 'M9 T L5 B M25 T L21 B M-3 14H33M-5 32H31'), '=': (24, 'M-3 16H27M-3 32H27'), '_': (28, 'M-3 46H31'),
    '❯': (16, 'M-2 3L15 23L-2 43'), '→': (34, 'M-3 23H32M19 6L35 23L19 40'), '←': (34, 'M37 23H2M15 6L-1 23L15 40'),
    '↑': (30, 'M15 B V4M-1 19L15 2L31 19'), '↓': (30, 'M15 T V42M-1 27L15 44L31 27'),
    '↗': (26, 'M0 42L25 9M4 5H27V32'), '⇄': (36, 'M-3 12H34M23 -2L37 12M39 34H2M13 48L-1 34'),
    '↻': (32, 'M28 28Q28 46 14 46Q0 46 0 28Q0 11 14 11H26M17 -3L30 11L17 25'),
    'Ⅱ': (16, 'M1 T V B M15 T V B'), '▶': (24, 'M3 3L21 23L3 43Z'),
}
ACCENTS = {'´': 'M12 -13L19 -23', '`': 'M16 -13L9 -23', '¨': 'M7 -13V-22M21 -13V-22', '^': 'M7 -12L14 -21L21 -12'}
MARKED = {'É': 'E´', 'È': 'E`', 'Ë': 'E¨', 'Ê': 'E^', 'Á': 'A´', 'À': 'A`', 'Ä': 'A¨', 'Ö': 'O¨', 'Ü': 'U¨', 'Ï': 'I¨', 'Ó': 'O´', 'Í': 'I´', 'Ú': 'U´'}
FREE = set(',$') | set(MARKED)
HEIGHT = 55.5          # of a capital, line and all
SCALE = 720/HEIGHT     # capitals as high as Arial's
SPACES = {' ': 13, '\u00a0': 13, '\u3000': 18}


def lines(path, top, bottom):
    """The centre lines of a path, its bends as short straights."""
    path = path.replace('T', str(top)).replace('B', str(bottom))
    out, x, y = [], 0, 0
    for kind, rest in re.findall(r'([MLHVQZ])([^MLHVQZ]*)', path):
        n = [float(v) for v in re.findall(r'-?\d+(?:\.\d+)?', rest)]
        if kind == 'M':
            out.append([tuple(n)]); x, y = n
            continue
        line = out[-1]
        if kind == 'Z':
            line.append(line[0]); continue
        if kind == 'Q':
            a, b, c, d = n
            line += [((1-t)**2*x+2*t*(1-t)*a+t*t*c, (1-t)**2*y+2*t*(1-t)*b+t*t*d) for t in (i/9 for i in range(1, 10))]
            x, y = c, d
            continue
        if kind == 'H': x = n[0]
        elif kind == 'V': y = n[0]
        else: x, y = n
        line.append((x, y))
    return out


def draw(char, pen_width, slant):
    """Its outline in font units, and how far the next letter stands."""
    base = MARKED[char][0] if char in MARKED else char
    width, path = GLYPHS[base]
    half, squash = pen_width/2, (HEIGHT-pen_width)/46
    top, bottom = -half/squash, 46+half/squash
    shapes = [LineString([(x, y*squash) for x, y in line]).buffer(half, cap_style='flat', join_style='mitre', mitre_limit=2.4)
              if line[0] != line[-1] else
              LineString([(x, y*squash) for x, y in line+line[1:2]]).buffer(half, cap_style='flat', join_style='mitre', mitre_limit=2.4)
              for line in lines(path, top, bottom)]
    shape = unary_union(shapes)
    if base not in FREE:
        shape = shape.intersection(box(-99, -half, 199, HEIGHT-half))
    if char in MARKED:
        shift = (width-28)/2
        shape = unary_union([shape, *(LineString([(x+shift, y*squash) for x, y in line]).buffer(half*.85, cap_style='flat')
                                      for line in lines(ACCENTS[MARKED[char][1]], top, bottom))])
    lean = tan(radians(11)) if slant else 0
    side = 3 + half

    def place(x, y):
        up = HEIGHT-half-y
        return round((x+side+(up-HEIGHT/2)*lean)*SCALE), round(up*SCALE)
    pen = TTGlyphPen(None)
    for part in getattr(shape, 'geoms', [shape]):
        part = orient(part.simplify(.05), -1)
        for ring in (part.exterior, *part.interiors):
            points = [place(*p) for p in ring.coords[:-1]]
            pen.moveTo(points[0])
            for p in points[1:]:
                pen.lineTo(p)
            pen.closePath()
    return pen.glyph(), round((width+2*side)*SCALE)


def font(pen_width, weight, slant):
    chars = [*GLYPHS, *MARKED]
    names = {c: 'u%04X' % ord(c) for c in chars}
    glyphs, metrics = {}, {}
    for c in chars:
        glyphs[names[c]], metrics[names[c]] = draw(c, pen_width, slant)
    empty = TTGlyphPen(None).glyph()
    for c, w in SPACES.items():
        names[c] = 'u%04X' % ord(c); glyphs[names[c]] = empty; metrics[names[c]] = round(w*SCALE)
    glyphs['.notdef'] = empty; metrics['.notdef'] = 400
    order = ['.notdef', *names.values()]
    cmap = {ord(c): n for c, n in names.items()}
    # There are capitals only: small letters look the same.
    cmap |= {ord(c.lower()): n for c, n in names.items() if len(c.lower()) == 1 and c.lower() != c}
    fb = FontBuilder(1000, isTTF=True)
    fb.setupGlyphOrder(order); fb.setupCharacterMap(cmap); fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({n: (metrics[n], fb.font['glyf'][n].xMin if hasattr(fb.font['glyf'][n], 'xMin') else 0) for n in order})
    # As much above a capital as below it, so that a letter stands in the middle of its line.
    fb.setupHorizontalHeader(ascent=840, descent=-120)
    fb.setupNameTable({'familyName': 'Pass', 'styleName': f'{weight}{" Italic" if slant else ""}'})
    fb.setupOS2(sTypoAscender=840, sTypoDescender=-120, sTypoLineGap=0, usWinAscent=840, usWinDescent=120, usWeightClass=weight, sCapHeight=720)
    fb.setupPost()
    fb.font.flavor = 'woff2'
    out = BytesIO(); fb.save(out)
    return b64encode(out.getvalue()).decode()


if __name__ == '__main__':
    faces = ',\n'.join(f"[{weight},'{'italic' if slant else 'normal'}','{font(pen, weight, slant)}']"
                       for pen, weight in ((7.2, 500), (9.6, 900)) for slant in (False, True))
    code = f'''// The letters of the game, made by tools/font.py. Don't edit by hand.
for(const [weight,style,data] of [
{faces}])document.fonts.add(new FontFace('Pass',Uint8Array.from(atob(data),c=>c.charCodeAt(0)),{{weight:String(weight),style}}));
'''
    file = ROOT/'font.js'
    file.write_text(code, encoding='utf-8')
    print(file.name, file.stat().st_size, 'bytes')

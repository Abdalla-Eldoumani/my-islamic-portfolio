"""Draws words with a font and prints them as outlines, a list of words for each job.

    python3 scripts/outlines.py < jobs.json

A job is {"font": path, "text": "..."} for running text, or {"font": path, "glyphs": "..."} for the
mushaf's page fonts, where one character is a whole word and its inks are layers. A variable font takes
"axes" too, like {"wght": 500}. gather.mjs calls it.
Lengths are thousandths of the letter size, y down from the baseline. Needs fonttools, brotli, uharfbuzz.
"""

import io
import json
import sys

import uharfbuzz as hb
from fontTools.pens.basePen import BasePen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

fonts = {}


class ShortPen(BasePen):
    """Writes an SVG path in whole numbers, each point as a step from the last one."""

    def __init__(self, glyphs):
        super().__init__(glyphs)
        self.out = ""
        self.at = (0, 0)
        self.last = ""

    def write(self, letter, *points):
        steps = []
        for x, y in points:
            steps += [round(x) - self.at[0], round(y) - self.at[1]]
        self.at = (round(points[-1][0]), round(points[-1][1]))
        text = letter if letter != self.last else ""
        for i, n in enumerate(steps):
            text += f"{n}" if n < 0 or (i == 0 and text) else f" {n}"
        self.out += text
        self.last = letter

    def _moveTo(self, point):
        self.last = ""
        self.write("m", point)
        self.start = self.at

    def _lineTo(self, point):
        self.write("l", point)

    def _qCurveToOne(self, control, point):
        self.write("q", control, point)

    def _curveToOne(self, first, second, point):
        self.write("c", first, second, point)

    def _closePath(self):
        self.out += "z"
        self.at = self.start
        self.last = ""


def load(path, axes):
    key = (path, str(axes))
    if key not in fonts:
        font = TTFont(path)
        if axes:
            font = instancer.instantiateVariableFont(font, axes)
        font.flavor = None
        plain = io.BytesIO()
        font.save(plain)
        fonts[key] = (font, hb.Font(hb.Face(plain.getvalue())))
    return fonts[key]


def path(font, placed):
    """One path for glyphs that stand at (name, x, y), and how far it reaches: left, top, right, bottom."""
    scale = 1000 / font["head"].unitsPerEm
    glyphs = font.getGlyphSet()
    pen = ShortPen(glyphs)
    bounds = BoundsPen(glyphs)
    for name, x, y in placed:
        move = (scale, 0, 0, -scale, x * scale, -y * scale)
        glyphs[name].draw(TransformPen(pen, move))
        glyphs[name].draw(TransformPen(bounds, move))
    return pen.out, [round(v) for v in bounds.bounds or (0, 0, 0, 0)]


def text_words(font, shaper, text):
    """Shapes the whole line once and cuts it at the spaces, so every word is as the font draws it in the line."""
    scale = 1000 / font["head"].unitsPerEm
    buffer = hb.Buffer()
    buffer.add_str(text)
    buffer.guess_segment_properties()
    hb.shape(shaper, buffer)
    order = font.getGlyphOrder()
    words = {}
    space = 0
    x = 0
    for info, at in zip(buffer.glyph_infos, buffer.glyph_positions):
        name = order[info.codepoint]
        if name == ".notdef":
            sys.exit(f"the font has no glyph for {text[info.cluster]!r}")
        index = text.count(" ", 0, info.cluster)
        if text[info.cluster] == " ":
            space = at.x_advance * scale
        else:
            word = words.setdefault(index, {"start": x, "placed": []})
            word["placed"].append((name, x + at.x_offset - word["start"], at.y_offset))
            word["end"] = x + at.x_advance
        x += at.x_advance
    out = []
    for index in sorted(words):
        word = words[index]
        d, box = path(font, word["placed"])
        out.append({"width": round((word["end"] - word["start"]) * scale), "box": box, "paths": [[0, d]]})
    return {"space": round(space), "words": out}


def page_words(font, glyphs):
    """The layers of each word: [entry in the font's palette, outline]."""
    colour = font["COLR"]
    names = font.getBestCmap()
    scale = 1000 / font["head"].unitsPerEm
    out = []
    for character in glyphs:
        name = names[ord(character)]
        paths = []
        box = None
        for layer in colour.ColorLayers[name]:
            d, reach = path(font, [(layer.name, 0, 0)])
            if not d:
                continue
            paths.append([layer.colorID, d, reach])
            box = reach if box is None else [min(box[0], reach[0]), min(box[1], reach[1]), max(box[2], reach[2]), max(box[3], reach[3])]
        out.append({"width": round(font["hmtx"][name][0] * scale), "box": box, "paths": paths})
    return {"words": out}


done = []
for job in json.load(sys.stdin):
    font, shaper = load(job["font"], job.get("axes"))
    done.append(page_words(font, job["glyphs"]) if "glyphs" in job else text_words(font, shaper, job["text"]))
json.dump(done, sys.stdout, ensure_ascii=False)

"""Cuts the page's fonts down to the letters it uses and writes them to src/fonts.

    python3 scripts/cut-fonts.py <folder with the clones> <folder with the originals>

Run it again after a text changes: it says which letters a font is missing. The originals are Kufam[wght].ttf,
Overpass[wght].ttf, Vazirmatn[wght].ttf, Archivo[wdth,wght].ttf and Amiri-Regular.ttf from github.com/google/fonts
(ofl/). The serif is the extension's own cut of Gentium Book Plus. All of them are under the SIL Open Font
License, and none of the six keeps its name for the whole font. Needs fonttools, brotli and uharfbuzz.
"""

import json
import re
import sys
from pathlib import Path

import uharfbuzz as hb
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = Path(__file__).resolve().parent.parent
CLONES, ORIGINALS = Path(sys.argv[1]), Path(sys.argv[2])
PIECES = ROOT / "src/data/pieces"

ASCII = "".join(map(chr, range(0x20, 0x7F))) + "\u00a0"
QUOTES = "‘’“”…"
FEATURES = "ccmp,locl,kern,mark,mkmk,init,medi,fina,rlig,liga,calt,tnum,lnum"


def said(*files):
    return "".join((ROOT / file).read_text(encoding="utf-8") for file in files)


def arabic(text):
    return "".join(sorted({c for c in text if "\u0600" <= c <= "\u06ff" or "\ufb50" <= c <= "\ufdff"}))


def shapes(file, text):
    """Every glyph a text passes through on its way to its last shape, in a line and word by word."""
    font = hb.Font(hb.Face(hb.Blob.from_file_path(str(file))))
    seen = set()
    for run in [text, *text.split()]:
        buffer = hb.Buffer()
        buffer.add_str(run)
        buffer.guess_segment_properties()
        # Before the first lookup the buffer still holds characters.
        buffer.set_message_func(lambda step: "lookup" in step and seen.update(glyph.codepoint for glyph in buffer.glyph_infos) or True)
        hb.shape(font, buffer)
        seen.update(glyph.codepoint for glyph in buffer.glyph_infos)
    return seen


def latin(text):
    return "".join(sorted({c for c in text if c < "\u0600" or "\u1e00" <= c <= "\u206f"} - set("\n\t")))


companion = (ROOT / "public/pieces/companion.json").read_text(encoding="utf-8")
signs = "".join(re.findall(r'(?:name|arabic): "([^"]+)"', said("src/data/projects.ts", "src/data/pieces/maqra.json").replace('"name":', "name:")))
prayers = arabic(said("src/rooms/salaat-widget.tsx"))
deeds = re.search("const HADITH = `([^`]+)`", said("src/rooms/bottom.tsx")).group(1)

CUTS = {
    "kufam": (ORIGINALS / "Kufam[wght].ttf", {"wght": 500}, "Abdalla Eldoumani’s Islamic projects,." + signs),
    "overpass": (ORIGINALS / "Overpass[wght].ttf", {"wght": (400, 500)}, ASCII + QUOTES + "éèçàêâîïôûœÉ" + "āīūĀĪŪḥṣṭḍẓḤṢṬḌẒ"),
    "vazirmatn": (ORIGINALS / "Vazirmatn[wght].ttf", {"wght": (400, 600)}, "0123456789:-<hm AFDMSIPgabeinrstuyT’" + prayers),
    "archivo": (ORIGINALS / "Archivo[wdth,wght].ttf", {"wdth": 100, "wght": 400}, "0123456789: Voicekpt Musr mdMvand"),
    # The popup needs these letters only when somebody asks it for Arabic. The hadith at the bottom is always there,
    # and as its text is fixed, its cut has nothing but the glyphs that text is made of.
    "amiri": (ORIGINALS / "Amiri-Regular.ttf", None, arabic(companion) + " ()،.\"‏"),
    "deeds": (ORIGINALS / "Amiri-Regular.ttf", None, arabic(deeds) + " \"‏"),
    # Overpass and the serif don't have these two, and the first one stands at the top of the page.
    "honorific": (ORIGINALS / "Amiri-Regular.ttf", None, "ﷺﷻ"),
    "serif": (CLONES / "islam-extension/chrome/assets/fonts/companion-serif-400.woff2", None, ASCII + latin(companion)),
    "serif-italic": (CLONES / "islam-extension/chrome/assets/fonts/companion-serif-400-italic.woff2", None, ASCII + latin(companion)),
}

for name, (file, axes, letters) in CUTS.items():
    font = TTFont(file, recalcTimestamp=False)
    known = font.getBestCmap()
    missing = {c for c in letters if ord(c) not in known and not 0x200B <= ord(c) <= 0x206F}
    if axes:
        font = instancer.instantiateVariableFont(font, axes)
    fixed = name == "deeds"
    subsetter = Subsetter(Options(layout_features=FEATURES.split(","), layout_closure=not fixed, name_IDs=[0, 1, 2, 3, 4, 5, 6, 13, 14], hinting=False, drop_tables=["DSIG", "STAT", "meta"]))
    subsetter.populate(text=letters, gids=shapes(file, deeds) if fixed else [])
    subsetter.subset(font)
    font.flavor = "woff2"
    out = ROOT / f"src/fonts/{name}.woff2"
    font.save(out)
    print(f"{out.name:20} {out.stat().st_size / 1000:5.1f} kB", f"  has no {' '.join(sorted(missing))}" if missing else "")

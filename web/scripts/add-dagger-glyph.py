"""Copy the dagger (U+2020) from each latin-ext font in public/fonts into its latin font.

The latin subsets from @fontsource 5.3.2 (the Google Fonts subsets) list U+2000-206F in
their unicode-range but have no glyph for U+2020, so the † of the report notes made every
report fetch the Inter and IBM Plex Mono latin-ext files. Both subsets of each font come
from the same font version with the same metrics and hinting tables, so the glyph, its
advance and its instructions move unchanged; it is appended to the glyph order, which
leaves every other glyph id, GSUB and GPOS as they were.

Run it once after replacing the fonts with new @fontsource files, from web/:
    python scripts/add-dagger-glyph.py public/fonts
It needs fontTools and brotli (pip install fonttools brotli), and does nothing to a latin
file that already has the glyph.
"""

import copy
import sys
from pathlib import Path

from fontTools.ttLib import TTFont

DAGGER = 0x2020
FONTS = [
    ("source-serif-4", "600"),
    ("inter", "400"),
    ("inter", "500"),
    ("inter", "600"),
    ("ibm-plex-mono", "400"),
    ("ibm-plex-mono", "500"),
]
SAME_TABLES = ("fpgm", "prep", "cvt ", "gasp")


def add_dagger(latin_path: Path, ext_path: Path) -> bool:
    # recalcBBoxes=False keeps head and hhea as the subsetter left them (the full font's
    # bounds), so nothing but the new glyph changes.
    latin, ext = TTFont(latin_path, recalcBBoxes=False), TTFont(ext_path)
    if DAGGER in latin.getBestCmap():
        return False
    name = ext.getBestCmap()[DAGGER]
    if name in latin.getGlyphOrder():
        raise SystemExit(f"{latin_path.name} already has a glyph called {name}")
    if latin["head"].unitsPerEm != ext["head"].unitsPerEm:
        raise SystemExit(f"{latin_path.name} and {ext_path.name} differ in unitsPerEm")
    for tag in SAME_TABLES:
        mine = latin[tag].compile(latin) if tag in latin else None
        theirs = ext[tag].compile(ext) if tag in ext else None
        if mine != theirs:
            raise SystemExit(f"{latin_path.name} and {ext_path.name} differ in {tag.strip()}")

    glyph = ext["glyf"][name]
    glyph.expand(ext["glyf"])
    if glyph.isComposite():
        raise SystemExit(f"{name} in {ext_path.name} is a composite glyph")

    order = list(latin.getGlyphOrder()) + [name]
    latin.setGlyphOrder(order)
    glyf = latin["glyf"]
    glyf.glyphOrder = order
    glyf.glyphs[name] = copy.deepcopy(glyph)
    latin["hmtx"][name] = ext["hmtx"][name]
    for table in latin["cmap"].tables:
        if table.isUnicode():
            table.cmap[DAGGER] = name

    gdef_latin = latin["GDEF"].table if "GDEF" in latin else None
    gdef_ext = ext["GDEF"].table if "GDEF" in ext else None
    if gdef_latin and gdef_latin.GlyphClassDef and gdef_ext and gdef_ext.GlyphClassDef:
        glyph_class = gdef_ext.GlyphClassDef.classDefs.get(name)
        if glyph_class:
            gdef_latin.GlyphClassDef.classDefs[name] = glyph_class

    program = glyph.program.getBytecode() if hasattr(glyph, "program") else b""
    maxp = latin["maxp"]
    if hasattr(maxp, "maxPoints"):
        maxp.maxPoints = max(maxp.maxPoints, len(glyph.coordinates))
        maxp.maxContours = max(maxp.maxContours, glyph.numberOfContours)
        maxp.maxSizeOfInstructions = max(maxp.maxSizeOfInstructions, len(program))

    latin.flavor = "woff2"
    latin.save(latin_path)
    return True


def main() -> None:
    folder = Path(sys.argv[1] if len(sys.argv) > 1 else "public/fonts")
    for family, weight in FONTS:
        latin = folder / f"{family}-latin-{weight}-normal.woff2"
        ext = folder / f"{family}-latin-ext-{weight}-normal.woff2"
        changed = add_dagger(latin, ext)
        print(f"{latin.name}: {'added U+2020' if changed else 'already has U+2020'}")


if __name__ == "__main__":
    main()

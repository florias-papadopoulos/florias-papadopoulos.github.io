"""Latin Modern Sans for the CV page (/cv/): cuts the seven woff2 files in static/fonts/lmsans down to the
characters the page can show, so they stay small (they are preloaded on /cv/, layouts/partials/head.html).

Run it after every change to data/cv.yaml (or to the fixed text of layouts/_default/cv.html), else a new
character shows in a fallback font:

    python3 tools/subset_cv_fonts.py           # rebuild the seven files
    python3 tools/subset_cv_fonts.py --check   # only say whether the files hold every needed character

The characters kept: printable basic Latin (all of it, so a new word never misses a letter), the no-break space,
every character of data/cv.yaml, of the page's fixed text (layouts/_default/cv.html, assets/js/site/cv.js) and of
the e-mail address (config.yml params.cvMail), with HTML entities decoded, plus the typographic quotes and dashes
Markdown makes. The sources are the OpenType files of TeX Live (GUST font licence, static/fonts/lmsans), the
layout features kept are kerning and ligatures (fi, fl, ff), as LaTeX sets them, and the hinting is kept. Needs fonttools and brotli.
"""
import html, os, re, sys
from fontTools import subset
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, "..")
OUT = os.path.join(SITE, "static", "fonts", "lmsans")
SRC = os.environ.get("LM_OTF", "/usr/share/texmf/fonts/opentype/public/lm")
FILES = ["lmsans10-regular", "lmsans10-oblique", "lmsans10-bold", "lmsans12-regular", "lmsans12-oblique",
         "lmsans17-regular", "lmsans17-oblique"]
TEXT = ["data/cv.yaml", "layouts/_default/cv.html", "assets/js/site/cv.js"]


def needed():
    chars = {chr(c) for c in range(0x20, 0x7F)}
    chars |= set("\u00a0\u2013\u2014\u2018\u2019\u201c\u201d\u2026")  # no-break space, dashes, curly quotes, ellipsis
    for rel in TEXT:
        chars |= set(html.unescape(open(os.path.join(SITE, rel), encoding="utf-8").read()))
    # the e-mail address is written reversed in config.yml; any order holds the same characters
    m = re.search(r"^\s*cvMail:.*$", open(os.path.join(SITE, "config.yml"), encoding="utf-8").read(), re.M)
    if m:
        chars |= set(m.group(0))
    return sorted(c for c in chars if ord(c) >= 0x20 and c not in "\u007f\u00ad")


def main():
    chars = needed()
    if "--check" in sys.argv:
        bad = 0
        for name in FILES:
            cmap = TTFont(os.path.join(OUT, name + ".woff2")).getBestCmap()
            miss = [c for c in chars if ord(c) not in cmap]
            # a character the font itself does not have (no source glyph) cannot be added
            src = TTFont(os.path.join(SRC, name + ".otf")).getBestCmap()
            miss = [c for c in miss if ord(c) in src]
            if miss:
                bad = 1
                print(name, "misses", "".join(miss))
        print("missing characters, run without --check" if bad else "all %d characters present" % len(chars))
        sys.exit(bad)
    opts = subset.Options()
    opts.flavor = "woff2"
    opts.layout_features = ["kern", "liga"]
    opts.name_IDs = [0, 1, 2, 3, 4, 5, 6]
    opts.desubroutinize = True      # the same outlines, written out in full: brotli packs them about 10% smaller
    for name in FILES:
        font = TTFont(os.path.join(SRC, name + ".otf"), recalcTimestamp=False)  # the same input gives the same file
        absent = [c for c in chars if ord(c) not in font.getBestCmap()]
        sub = subset.Subsetter(opts)
        sub.populate(unicodes=[ord(c) for c in chars])
        sub.subset(font)
        path = os.path.join(OUT, name + ".woff2")
        font.flavor = "woff2"
        font.save(path)
        print("%-18s %6d bytes, %d characters%s" % (name, os.path.getsize(path), len(font.getBestCmap()),
              ("  (not in the font: %s)" % "".join(absent)) if absent else ""))


if __name__ == "__main__":
    main()

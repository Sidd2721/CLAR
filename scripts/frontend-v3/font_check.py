from fontTools.ttLib import TTFont
import sys

for p in sys.argv[1:]:
    f = TTFont(p)
    cmap = f.getBestCmap()
    feats = set(r.FeatureTag for r in f['GSUB'].table.FeatureList.FeatureRecord) if 'GSUB' in f else set()
    print(p, '| rupee U+20B9:', 0x20B9 in cmap, '| tnum:', 'tnum' in feats)

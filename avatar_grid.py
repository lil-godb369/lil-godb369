import json
import sys
from pathlib import Path


def main():
    img_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("data/avatar.jpg")
    size = int(sys.argv[2]) if len(sys.argv) > 2 else 36
    out_path = Path(sys.argv[3]) if len(sys.argv) > 3 else Path("data/avatar-grid.json")

    if not img_path.exists():
        print(f"Avatar not found: {img_path}", file=sys.stderr)
        sys.exit(1)

    from PIL import Image, ImageEnhance, ImageFilter, ImageOps

    img = Image.open(img_path).convert("RGB")
    img = ImageOps.fit(img, (256, 256), method=Image.Resampling.LANCZOS, centering=(0.5, 0.42))
    # Sharpen facial features (glasses, eyes, mouth) before downsampling
    img = img.filter(ImageFilter.UnsharpMask(radius=1.8, percent=140, threshold=2))
    img = img.resize((size, size), resample=Image.Resampling.LANCZOS)
    img = ImageEnhance.Contrast(img).enhance(1.18)

    # Custom luminance weighting: dampen pure red curtain background so face & plushie pop cleanly
    rgb = list(img.getdata())
    lums = [0.22 * r + 0.56 * g + 0.22 * b for (r, g, b) in rgb]

    sorted_lums = sorted(lums)
    lo = sorted_lums[int(len(sorted_lums) * 0.06)]
    hi = sorted_lums[int(len(sorted_lums) * 0.97)]
    span = max(1.0, hi - lo)

    grid = []
    levels = 8  # 0..7 smooth tonal steps for crisp portrait recognition
    for y in range(size):
        row = []
        for x in range(size):
            r, g, b = rgb[y * size + x]
            # Extra dampening for strongly saturated red curtain pixels (R >> G and R >> B)
            redness = max(0.0, (r - max(g, b)) / 255.0)
            v = lums[y * size + x]
            norm = (v - lo) / span
            if redness > 0.35 and g < 85 and b < 85:
                norm *= 0.25
            norm = max(0.0, min(1.0, norm))
            lvl = int(round(norm * (levels - 1)))
            row.append(lvl)
        grid.append(row)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps({"size": size, "levels": levels, "grid": grid}), encoding="utf-8")
    print(f"Wrote {out_path} ({size}x{size}, {levels} levels)")


if __name__ == "__main__":
    main()

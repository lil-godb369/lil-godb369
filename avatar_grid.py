import json
import sys
from pathlib import Path

def main():
    img_path = Path(sys.argv[1]) if len(sys.argv) > 1 else Path("data/avatar.jpg")
    size = int(sys.argv[2]) if len(sys.argv) > 2 else 22
    out_path = Path(sys.argv[3]) if len(sys.argv) > 3 else Path("data/avatar-grid.json")

    if not img_path.exists():
        print(f"Avatar not found: {img_path}", file=sys.stderr)
        sys.exit(1)

    from PIL import Image, ImageOps, ImageEnhance

    img = Image.open(img_path).convert("RGB")
    img = ImageOps.fit(img, (size, size), method=Image.Resampling.LANCZOS)
    img = ImageEnhance.Contrast(img).enhance(1.35)
    gray = img.convert("L")

    pixels = list(gray.getdata())
    lo = min(pixels)
    hi = max(pixels)
    span = max(1, hi - lo)

    grid = []
    for y in range(size):
        row = []
        for x in range(size):
            v = pixels[y * size + x]
            norm = (v - lo) / span
            # Map to 0..4 bucket (0 = darkest background, 4 = brightest highlight)
            if norm < 0.16:
                lvl = 0
            elif norm < 0.36:
                lvl = 1
            elif norm < 0.58:
                lvl = 2
            elif norm < 0.80:
                lvl = 3
            else:
                lvl = 4
            row.append(lvl)
        grid.append(row)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps({"size": size, "grid": grid}), encoding="utf-8")
    print(f"Wrote {out_path} ({size}x{size})")

if __name__ == "__main__":
    main()

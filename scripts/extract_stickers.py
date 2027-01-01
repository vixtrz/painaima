#!/usr/bin/env python3
"""
Extract crisp transparent die-cut PNG stickers from flat chroma-green (#00D166) Flow renders.
Uses corner BFS flood-fill so ONLY outer chroma background is removed, preserving 100% of
the thick white die-cut vinyl border and muted sage/olive tones inside the sticker.
"""
import os
import sys
from collections import deque
from pathlib import Path
from PIL import Image, ImageFilter

RAW_DIR = Path("/home/ottery/workspace/painaima/raw-stickers")
OUT_DIR = Path("/home/ottery/workspace/painaima/public/stickers")
OUT_DIR.mkdir(parents=True, exist_ok=True)


def is_chroma_bg(r: int, g: int, b: int, bg_rgb: tuple[int, int, int]) -> bool:
    br, bg, bb = bg_rgb
    # Distance to sampled corner green OR strong lime-green chroma dominance
    dist = abs(r - br) + abs(g - bg) + abs(b - bb)
    if dist < 115:
        return True
    # Catch JPEG compression ringing right against the white sticker border
    if g > 130 and (g - r) > 35 and (g - b) > 25:
        return True
    return False


def extract_one(src: Path, dst: Path, max_size: int = 640) -> None:
    im = Image.open(src).convert("RGBA")
    w, h = im.size
    px = im.load()

    # Sample background from the 4 corners
    corners = [px[4, 4][:3], px[w - 5, 4][:3], px[4, h - 5][:3], px[w - 5, h - 5][:3]]
    bg_rgb = (
        sum(c[0] for c in corners) // 4,
        sum(c[1] for c in corners) // 4,
        sum(c[2] for c in corners) // 4,
    )

    visited = bytearray(w * h)
    mask = bytearray(w * h)  # 1 = outer background
    q = deque()

    # Seed all 4 border edges
    for x in range(w):
        for y in (0, h - 1):
            idx = y * w + x
            if not visited[idx]:
                visited[idx] = 1
                r, g, b, _ = px[x, y]
                if is_chroma_bg(r, g, b, bg_rgb):
                    mask[idx] = 1
                    q.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            idx = y * w + x
            if not visited[idx]:
                visited[idx] = 1
                r, g, b, _ = px[x, y]
                if is_chroma_bg(r, g, b, bg_rgb):
                    mask[idx] = 1
                    q.append((x, y))

    while q:
        x, y = q.popleft()
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                idx = ny * w + nx
                if not visited[idx]:
                    visited[idx] = 1
                    r, g, b, _ = px[nx, ny]
                    if is_chroma_bg(r, g, b, bg_rgb):
                        mask[idx] = 1
                        q.append((nx, ny))

    # Also clear any enclosed bright lime-green chroma holes (e.g. inside a map pin hole)
    for y in range(h):
        row_off = y * w
        for x in range(w):
            if not mask[row_off + x]:
                r, g, b, _ = px[x, y]
                if g > 150 and (g - r) > 70 and (g - b) > 50:
                    mask[row_off + x] = 1

    # Build alpha channel & de-spill 2px boundary right against the white sticker edge
    # Find pixels adjacent to mask within 2px
    edge1 = set()
    for y in range(h):
        row_off = y * w
        for x in range(w):
            if mask[row_off + x]:
                px[x, y] = (255, 255, 255, 0)
            else:
                # check 4-neighbors
                if (
                    (x > 0 and mask[row_off + x - 1])
                    or (x < w - 1 and mask[row_off + x + 1])
                    or (y > 0 and mask[row_off - w + x])
                    or (y < h - 1 and mask[row_off + w + x])
                ):
                    edge1.add((x, y))

    edge2 = set()
    for x, y in edge1:
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and not mask[ny * w + nx] and (nx, ny) not in edge1:
                edge2.add((nx, ny))

    # Clean green fringe on outer 2px of white die-cut border
    for x, y in edge1:
        r, g, b, a = px[x, y]
        if g > r + 8 and g > b + 5:
            # Semi-transparent anti-aliased edge or pure white edge
            lum = (r + b) // 2
            if lum < 170:
                px[x, y] = (250, 248, 244, max(0, min(255, int((lum - 80) * 2.2))))
            else:
                px[x, y] = (252, 250, 247, 230)
    for x, y in edge2:
        r, g, b, a = px[x, y]
        if g > r + 8 and g > b + 5 and r > 150:
            neutral = min(255, max(r, b) + 12)
            px[x, y] = (neutral, neutral, neutral, 255)

    # Slight alpha feathering for crisp anti-aliased sticker edges
    alpha = im.split()[3]
    alpha = alpha.filter(ImageFilter.GaussianBlur(radius=0.6))
    im.putalpha(alpha)

    # Crop tightly to non-transparent bounding box with clean padding
    bbox = im.getbbox()
    if bbox:
        pad = 16
        x0 = max(0, bbox[0] - pad)
        y0 = max(0, bbox[1] - pad)
        x1 = min(w, bbox[2] + pad)
        y1 = min(h, bbox[3] + pad)
        im = im.crop((x0, y0, x1, y1))

    # Resize proportionally to max_size on longest edge
    im.thumbnail((max_size, max_size), Image.Resampling.LANCZOS)
    im.save(dst, "PNG", optimize=True)
    print(f"OK {src.name} -> {dst.name} ({im.size[0]}x{im.size[1]}, {dst.stat().st_size // 1024} KB)")


def main() -> None:
    targets = sys.argv[1:] if len(sys.argv) > 1 else [p.stem for p in sorted(RAW_DIR.glob("*.jpg"))]
    for name in targets:
        src = RAW_DIR / f"{name}.jpg"
        if not src.exists():
            print(f"SKIP missing {src}")
            continue
        dst = OUT_DIR / f"{name}.png"
        extract_one(src, dst)


if __name__ == "__main__":
    main()

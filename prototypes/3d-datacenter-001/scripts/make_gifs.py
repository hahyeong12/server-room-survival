"""Assemble README GIFs from frames captured by scripts/readme-shots.mjs (real game screens).

Usage: python scripts/make_gifs.py <frames dir> <out dir>
Frames are downscaled to 960 px wide and share one adaptive palette per GIF to keep files small.
"""
import sys
from pathlib import Path

from PIL import Image

SETS = {'route': 110, 'allocation': 360, 'recovery': 260}   # frame duration (ms)


def build(frames: Path, out: Path, name: str, ms: int) -> None:
    files = sorted(frames.glob(f'{name}-*.png'))
    if not files:
        print(f'{name}: no frames')
        return
    imgs = []
    for f in files:
        im = Image.open(f).convert('RGB')
        im = im.resize((960, round(im.height * 960 / im.width)), Image.LANCZOS)
        imgs.append(im)
    base = imgs[0].quantize(colors=128, method=Image.Quantize.MEDIANCUT)
    pal = [im.quantize(palette=base, dither=Image.Dither.NONE) for im in imgs]
    target = out / f'{name}.gif'
    pal[0].save(target, save_all=True, append_images=pal[1:], duration=ms, loop=0, optimize=True)
    print(f'{name}: {len(files)} frames -> {target} ({target.stat().st_size // 1024} KiB)')


if __name__ == '__main__':
    src, dst = Path(sys.argv[1]), Path(sys.argv[2])
    dst.mkdir(parents=True, exist_ok=True)
    for key, duration in SETS.items():
        build(src, dst, key, duration)

#!/usr/bin/env python3
"""Generate tile sprites, simple SFX, and game-ready PNG copies for 咕噜回家."""
from __future__ import annotations

import math
import os
import struct
import wave
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "assets-source"
PROJ_TEX = ROOT / "project" / "assets" / "textures"
PROJ_AUDIO = ROOT / "project" / "assets" / "audio"


def ensure_dirs() -> None:
    for p in [
        SRC / "tiles",
        SRC / "sfx",
        SRC / "ui",
        PROJ_TEX / "characters",
        PROJ_TEX / "homes",
        PROJ_TEX / "obstacles",
        PROJ_TEX / "ui",
        PROJ_TEX / "tiles",
        PROJ_TEX / "backgrounds",
        PROJ_TEX / "icon",
        PROJ_AUDIO / "sfx",
        PROJ_AUDIO / "bgm",
    ]:
        p.mkdir(parents=True, exist_ok=True)


def rounded_rect(draw: ImageDraw.ImageDraw, box, radius: int, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def make_wall(size: int = 128) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rounded_rect(d, (6, 6, size - 7, size - 7), 18, (168, 176, 186, 255), (132, 140, 150, 255), 3)
    d.rounded_rectangle((18, 18, size - 22, size - 48), 10, fill=(196, 202, 210, 220))
    return img.filter(ImageFilter.SMOOTH)


def make_snow(size: int = 128) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rounded_rect(d, (4, 28, size - 5, size - 8), 20, (232, 246, 255, 255), (186, 224, 246, 255), 3)
    for cx, cy, r in [(28, 48, 7), (64, 40, 9), (96, 52, 6), (48, 72, 5), (86, 80, 6)]:
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 255, 255, 230))
    return img


def make_ramp(size: int = 128, direction: str = "ne") -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    pts = {
        "ne": [(8, size - 8), (size - 8, size - 8), (size - 8, 8)],
        "nw": [(8, 8), (8, size - 8), (size - 8, size - 8)],
        "se": [(8, 8), (size - 8, 8), (size - 8, size - 8)],
        "sw": [(8, 8), (size - 8, 8), (8, size - 8)],
    }[direction]
    d.polygon(pts, fill=(214, 186, 150, 255), outline=(176, 142, 108, 255))
    # chevron arrows along slope
    mid = size // 2
    d.regular_polygon((mid, mid, 14), 3, rotation={"ne": 45, "nw": -45, "se": 135, "sw": -135}[direction], fill=(255, 236, 210, 230))
    return img


def make_occupied_badge(size: int = 128) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle((8, 40, size - 8, size - 28), 16, fill=(255, 214, 138, 255), outline=(232, 168, 72, 255), width=3)
    d.ellipse((size // 2 - 16, 18, size // 2 + 16, 50), fill=(255, 232, 170, 255))
    d.text((size // 2 - 28, 58), "IN", fill=(140, 84, 24, 255))
    return img


def make_undo_btn(size: int = 128) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse((8, 8, size - 8, size - 8), fill=(255, 244, 230, 255), outline=(214, 186, 150, 255), width=4)
    d.arc((32, 32, size - 32, size - 32), start=40, end=300, fill=(120, 168, 148, 255), width=8)
    d.polygon([(34, 40), (52, 28), (56, 52)], fill=(120, 168, 148, 255))
    return img


def make_reset_btn(size: int = 128) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.ellipse((8, 8, size - 8, size - 8), fill=(255, 236, 230, 255), outline=(232, 170, 150, 255), width=4)
    d.arc((36, 36, size - 36, size - 36), start=20, end=320, fill=(214, 110, 96, 255), width=8)
    return img


def chroma_key_cream(im: Image.Image, threshold: int = 38) -> Image.Image:
    """Make near-cream / near-white studio backgrounds transparent."""
    im = im.convert("RGBA")
    px = im.load()
    w, h = im.size
    corners = [px[2, 2], px[w - 3, 2], px[2, h - 3], px[w - 3, h - 3]]
    br, bg, bb, _ = [sum(c[i] for c in corners) // 4 for i in range(4)]
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if abs(r - br) + abs(g - bg) + abs(b - bb) < threshold * 3 and min(r, g, b) > 180:
                px[x, y] = (r, g, b, 0)
    return im


def fit_square(im: Image.Image, size: int) -> Image.Image:
    im = im.convert("RGBA")
    im.thumbnail((size, size), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    x = (size - im.width) // 2
    y = (size - im.height) // 2
    canvas.paste(im, (x, y), im)
    return canvas


def process_art() -> None:
    mapping = [
        (SRC / "characters" / "frog.png", PROJ_TEX / "characters" / "frog.png", 256, True),
        (SRC / "characters" / "chick.png", PROJ_TEX / "characters" / "chick.png", 256, True),
        (SRC / "characters" / "fox.png", PROJ_TEX / "characters" / "fox.png", 256, True),
        (SRC / "characters" / "lion.png", PROJ_TEX / "characters" / "lion.png", 256, True),
        (SRC / "characters" / "dolphin.png", PROJ_TEX / "characters" / "dolphin.png", 256, True),
        (SRC / "homes" / "home-frog.png", PROJ_TEX / "homes" / "home-frog.png", 256, True),
        (SRC / "homes" / "home-chick.png", PROJ_TEX / "homes" / "home-chick.png", 256, True),
        (SRC / "homes" / "home-fox.png", PROJ_TEX / "homes" / "home-fox.png", 256, True),
        (SRC / "homes" / "home-lion.png", PROJ_TEX / "homes" / "home-lion.png", 256, True),
        (SRC / "homes" / "home-dolphin.png", PROJ_TEX / "homes" / "home-dolphin.png", 256, True),
        (SRC / "obstacles" / "portal.png", PROJ_TEX / "obstacles" / "portal.png", 256, True),
        (SRC / "obstacles" / "oneway.png", PROJ_TEX / "obstacles" / "oneway.png", 256, True),
        (SRC / "obstacles" / "spring.png", PROJ_TEX / "obstacles" / "spring.png", 256, True),
        (SRC / "obstacles" / "gravity-field.png", PROJ_TEX / "obstacles" / "gravity-field.png", 256, True),
        (SRC / "ui" / "btn-up.png", PROJ_TEX / "ui" / "btn-up.png", 256, True),
        (SRC / "ui" / "btn-down.png", PROJ_TEX / "ui" / "btn-down.png", 256, True),
        (SRC / "ui" / "btn-left.png", PROJ_TEX / "ui" / "btn-left.png", 256, True),
        (SRC / "ui" / "btn-right.png", PROJ_TEX / "ui" / "btn-right.png", 256, True),
        (SRC / "icon" / "app-icon.png", PROJ_TEX / "icon" / "app-icon.png", 256, False),
        (SRC / "backgrounds" / "bg-play.png", PROJ_TEX / "backgrounds" / "bg-play.png", 0, False),
        (SRC / "backgrounds" / "splash.png", PROJ_TEX / "backgrounds" / "splash.png", 0, False),
    ]
    for src, dst, size, key in mapping:
        if not src.exists():
            print("missing", src)
            continue
        im = Image.open(src)
        if size:
            im.thumbnail((size * 2, size * 2), Image.Resampling.LANCZOS)
        elif src.name == "bg-play.png":
            im = im.convert("RGB").resize((750, 1334), Image.Resampling.LANCZOS)
        elif src.name == "splash.png":
            im = im.convert("RGB").resize((1280, 720), Image.Resampling.LANCZOS)
        if key:
            im = chroma_key_cream(im)
        if size:
            im = fit_square(im, size)
        elif src.name == "bg-play.png":
            im = im.convert("RGB").resize((750, 1334), Image.Resampling.LANCZOS)
        elif src.name == "splash.png":
            im = im.convert("RGB").resize((1280, 720), Image.Resampling.LANCZOS)
        dst.parent.mkdir(parents=True, exist_ok=True)
        im.save(dst, "PNG", optimize=True)
        print("wrote", dst, dst.stat().st_size)


def write_tiles() -> None:
    tiles = {
        "wall.png": make_wall(),
        "snow.png": make_snow(),
        "ramp-ne.png": make_ramp(128, "ne"),
        "ramp-nw.png": make_ramp(128, "nw"),
        "ramp-se.png": make_ramp(128, "se"),
        "ramp-sw.png": make_ramp(128, "sw"),
        "occupied.png": make_occupied_badge(),
        "btn-undo.png": make_undo_btn(),
        "btn-reset.png": make_reset_btn(),
    }
    for name, img in tiles.items():
        folder = "ui" if name.startswith("btn") or name == "occupied.png" else "tiles"
        src_path = SRC / ("ui" if folder == "ui" else "tiles") / name
        dst_path = PROJ_TEX / folder / name
        img.save(src_path, "PNG")
        img.save(dst_path, "PNG")
        print("tile", name)


def synth_tone(freq: float, duration: float, volume: float = 0.3, sample_rate: int = 22050, kind: str = "sine") -> list[int]:
    n = int(sample_rate * duration)
    data = []
    for i in range(n):
        t = i / sample_rate
        env = min(1.0, i / (sample_rate * 0.02)) * max(0.0, 1.0 - i / n)
        if kind == "sine":
            v = math.sin(2 * math.pi * freq * t)
        elif kind == "noise":
            v = ((i * 1103515245 + 12345) % 32768) / 16384.0 - 1.0
        elif kind == "whoosh":
            v = math.sin(2 * math.pi * (freq + 420 * t) * t) * 0.7 + (((i * 214013 + 2531011) % 32768) / 32768.0 - 0.5) * 0.3
        else:
            v = math.sin(2 * math.pi * freq * t)
        data.append(int(max(-32767, min(32767, v * env * volume * 32767))))
    return data


def write_wav(path: Path, samples: list[int], sample_rate: int = 22050) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "w") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sample_rate)
        w.writeframes(b"".join(struct.pack("<h", s) for s in samples))


def write_sfx() -> None:
    specs = {
        "gravity-switch.wav": synth_tone(220, 0.18, 0.22, kind="whoosh"),
        "roll.wav": synth_tone(90, 0.28, 0.12, kind="noise"),
        "bump.wav": synth_tone(140, 0.09, 0.28, kind="sine"),
        "home-success.wav": synth_tone(523.25, 0.12, 0.25) + synth_tone(659.25, 0.16, 0.25) + synth_tone(783.99, 0.22, 0.22),
        "home-fail.wav": synth_tone(220, 0.08, 0.2) + synth_tone(180, 0.12, 0.16),
        "win.wav": synth_tone(392, 0.12, 0.22) + synth_tone(523, 0.12, 0.22) + synth_tone(659, 0.12, 0.22) + synth_tone(784, 0.28, 0.24),
        "click.wav": synth_tone(880, 0.05, 0.18, kind="sine"),
    }
    for name, samples in specs.items():
        write_wav(SRC / "sfx" / name, samples)
        write_wav(PROJ_AUDIO / "sfx" / name, samples)
        print("sfx", name)


def main() -> None:
    ensure_dirs()
    process_art()
    write_tiles()
    write_sfx()
    print("done")


if __name__ == "__main__":
    main()

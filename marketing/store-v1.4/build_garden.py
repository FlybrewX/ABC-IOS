"""Build the 07 Letter Garden App Store screenshots in the style of en-US/iphone/07-letter-garden.png:
soft mint-to-sky gradient, dark green text, flower sticker + watering can art.

    python marketing/store-v1.4/build_garden.py

Inputs:  captures/<device>/07-letter-garden.png (from capture-garden.js), garden art from assets/.
Output:  <locale>/<device>/07-letter-garden.png. The en-US iPhone image already exists and is
         kept as is unless --all is passed.
"""
from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw

import build as b  # shared fonts, wrapping, framing and shadows

ASSETS = b.HERE.parents[1] / "assets" / "images"
NAME = "07-letter-garden"
INK, SUB_INK = (36, 61, 49), (52, 86, 68)
# Corner colours sampled from en-US/iphone/07-letter-garden.png: top-left, top-right, bottom-left, bottom-right.
CORNERS = ((212, 240, 217), (199, 232, 252), (218, 244, 200), (203, 236, 234))

CAPTIONS = {
    "en-US": ("Grow a|Letter Garden", "Hear a letter. Hold its pot|to grow a flower.", "Included with Unlock All Games"),
    "ar-SA": ("ازرع|حديقة الحروف", "اسمع الحرف واضغط مطوّلاً|على أصيصه لتنمو الزهرة", "ضمن فتح جميع الألعاب"),
}


def gradient(w: int, h: int) -> Image.Image:
    """Bilinear blend of the four corner colours."""
    small = Image.new("RGB", (2, 2))
    small.putdata(CORNERS)
    return small.resize((w, h), Image.BILINEAR).convert("RGBA")


def garden_art(height: int) -> Image.Image:
    """Flower sticker with the watering can pouring towards it, like the en-US iPhone image."""
    flower = b.Image.open(ASSETS / "stickers" / "sticker-flower.png").convert("RGBA")
    can = b.Image.open(ASSETS / "garden" / "garden-can.png").convert("RGBA")
    flower, can = flower.crop(flower.getbbox()), can.crop(can.getbbox())
    fh, ch = height, round(height * 0.78)
    flower = flower.resize((round(flower.width * fh / flower.height), fh), Image.LANCZOS)
    can = can.resize((round(can.width * ch / can.height), ch), Image.LANCZOS)
    overlap = round(flower.width * 0.12)
    out = Image.new("RGBA", (flower.width + can.width - overlap, height), (0, 0, 0, 0))
    out.alpha_composite(flower, (0, 0))
    out.alpha_composite(can, (flower.width - overlap, height - ch))
    return out


def build_iphone(locale, capture, title, feature, foot):
    W, H = b.SIZES["iphone"]
    canvas = gradient(W, H)
    draw = ImageDraw.Draw(canvas)
    rtl = locale.startswith("ar")
    panel_w = W * 0.255
    cx = panel_w / 2 + 20
    tf = b.font(locale, True, 112)
    lines = b.wrap(draw, title, locale, tf, panel_w - 40)
    while len(lines) > title.count("|") + 1:
        tf = b.font(locale, True, tf.size - 4)
        lines = b.wrap(draw, title, locale, tf, panel_w - 40)
    y = H * 0.12
    for line in lines:
        draw.text((cx, y), line, font=tf, fill=INK, anchor="mt", **b.text_opts(locale))
        y += tf.size * (1.25 if rtl else 1.1)
    ff = b.font(locale, False, 54)
    while any(draw.textlength(l, font=ff, **b.text_opts(locale)) > panel_w - 30 for l in b.wrap(draw, feature, locale, ff, 10**6)):
        ff = b.font(locale, False, ff.size - 2)
    y += 50
    for line in b.wrap(draw, feature, locale, ff, 10**6):
        draw.text((cx, y), line, font=ff, fill=SUB_INK, anchor="mt", **b.text_opts(locale))
        y += ff.size * (1.3 if rtl else 1.18)
    art = garden_art(round(H * 0.25))
    canvas.alpha_composite(art, (round(cx - art.width / 2), round(H * 0.5)))
    sf = b.fit_font(draw, foot, locale, False, 40, panel_w - 20)
    draw.text((cx, H * 0.79), foot, font=sf, fill=SUB_INK, anchor="mm", **b.text_opts(locale))
    # capture window: x 27–98%, y 13–87%, like the en-US iPhone image
    img, shadow = b.framed(capture, round(W * 0.71), round(H * 0.74))
    x = round(W * 0.27 + (W * 0.71 - img.width) / 2)
    y = round(H * 0.13 + (H * 0.74 - img.height) / 2)
    b.paste_with_shadow(canvas, img, shadow, x, y)
    return canvas


def build_ipad(locale, capture, title, feature, foot):
    W, H = b.SIZES["ipad"]
    canvas = gradient(W, H)
    draw = ImageDraw.Draw(canvas)
    title, feature = title.replace("|", " "), feature.replace("|", " ")
    tf = b.fit_font(draw, title, locale, True, 132, W * 0.84)
    draw.text((W / 2, H * 0.065), title, font=tf, fill=INK, anchor="mm", **b.text_opts(locale))
    ff = b.fit_font(draw, feature, locale, False, 64, W * 0.8)
    draw.text((W / 2, H * 0.125), feature, font=ff, fill=SUB_INK, anchor="mm", **b.text_opts(locale))
    sf = b.fit_font(draw, foot, locale, False, 46, W * 0.6)
    draw.text((W / 2, H * 0.168), foot, font=sf, fill=SUB_INK, anchor="mm", **b.text_opts(locale))
    # capture window: x 7–93%, y 20–96%
    img, shadow = b.framed(capture, round(W * 0.86), round(H * 0.76))
    x, y = round((W - img.width) / 2), round(H * 0.2 + (H * 0.76 - img.height) / 2)
    b.paste_with_shadow(canvas, img, shadow, x, y)
    art = garden_art(round(H * 0.2))
    ax = W - art.width - 30 if locale.startswith("ar") else 30
    canvas.alpha_composite(art, (ax, H - art.height - 20))
    return canvas


def main():
    rebuild_all = "--all" in sys.argv
    for locale, (title, feature, foot) in CAPTIONS.items():
        for device, builder in (("iphone", build_iphone), ("ipad", build_ipad)):
            path = b.HERE / locale / device / f"{NAME}.png"
            if locale == "en-US" and device == "iphone" and path.exists() and not rebuild_all:
                print("kept", path.relative_to(b.HERE))
                continue
            capture = Image.open(b.CAPTURES / device / f"{NAME}.png")
            img = builder(locale, capture, title, feature, foot).convert("RGB")
            assert img.size == b.SIZES[device], (img.size, device)
            path.parent.mkdir(parents=True, exist_ok=True)
            img.save(path, optimize=True)
            print(path.relative_to(b.HERE), img.size)


if __name__ == "__main__":
    main()

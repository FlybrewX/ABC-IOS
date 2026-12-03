"""Build the 1.4 App Store screenshots: Codex backgrounds + web captures + headlines.

    python marketing/store-v1.4/build.py

Inputs:  marketing/art/store-bg-<n>-<device>.jpg, marketing/art/mascot-*.png,
         marketing/store-v1.4/captures/<device>/<nn>-*.png (from capture.js)
Output:  marketing/store-v1.4/<locale>/<device>/<nn>-<name>.png at the exact store sizes,
         and a contact sheet per locale.
"""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).resolve().parent
ART = HERE.parent / "art"
CAPTURES = HERE / "captures"
FONTS = Path("C:/Windows/Fonts")
LATIN_BOLD = FONTS / "seguibl.ttf"      # Segoe UI Black
LATIN_REGULAR = FONTS / "segoeuib.ttf"  # Segoe UI Bold
ARABIC_BOLD = FONTS / "DUBAI-BOLD.TTF"
ARABIC_REGULAR = FONTS / "DUBAI-MEDIUM.TTF"

SIZES = {"iphone": (2796, 1290), "ipad": (2752, 2064)}
INK = (45, 38, 84)
SUB_INK = (86, 76, 120)

# (capture file, background theme, mascot or None, mascot side)
FRAMES = [
    ("01-world-map", 1, "mascot-duo-hug", "right"),
    ("02-hungry-monster", 2, "mascot-boy-point", "left"),
    ("03-alphabet-train", 3, None, None),
    ("04-star-catcher", 4, "mascot-boy-cheer", "right"),
    ("05-memory-cards", 5, "mascot-girl-wave", "left"),
    ("06-sticker-book", 6, "mascot-boy-cheer", "right"),
]

# "|" marks where the iPhone's narrow headline panel breaks a line; the iPad shows one line.
# "¦" breaks the same way, but becomes a " · " separator on the iPad.
CAPTIONS = {
    "en-US": [
        ("14 ABC Games.|No Ads.", "Works offline  ·  No account¦No subscriptions"),
        ("Feed the Monster|Its Letter", "Drag the cookie with the|letter it asks for"),
        ("Fix the|Alphabet Train", "Find the missing letter|and off it goes"),
        ("Catch the|Letter Stars", "New: Star Catcher,|Echo Drums and Letter Garden"),
        ("Match Letters|to Pictures", "Memory Cards with big letters,|small letters and pictures"),
        ("Stickers and a|Pet That Grows", "Every win earns a sticker|and helps the pet grow"),
    ],
    "ar-SA": [
        ("١٤ لعبة للحروف|بدون إعلانات", "يعمل بدون إنترنت  ·  بدون حساب¦بدون اشتراكات"),
        ("أطعم الوحش حرفه!", "اسحب الكعكة التي عليها|الحرف المطلوب"),
        ("أعد الحروف|إلى القطار", "ابحث عن الحرف الناقص|لينطلق القطار"),
        ("التقط نجوم|الحروف", "جديد: صائد النجوم|وطبول الصدى وحديقة الحروف"),
        ("طابق كل حرف|مع صورته", "بطاقات الذاكرة بالحروف|الكبيرة والصغيرة والصور"),
        ("ملصقات وحيوان|أليف يكبر", "كل فوز يمنح ملصقاً|ويساعد الحيوان على النمو"),
    ],
}
# Text colours per background theme: dark ink, except white on the night-violet theme 4.
INKS = {4: ((255, 255, 255), (226, 218, 255))}


def font(locale: str, bold: bool, size: int) -> ImageFont.FreeTypeFont:
    if locale.startswith("ar"):
        return ImageFont.truetype(str(ARABIC_BOLD if bold else ARABIC_REGULAR), size)
    return ImageFont.truetype(str(LATIN_BOLD if bold else LATIN_REGULAR), size)


def text_opts(locale: str) -> dict:
    return dict(direction="rtl", language="ar", features=["kern", "liga"]) if locale.startswith("ar") else {}


def fit_font(draw, text, locale, bold, size, max_width):
    """Largest font at or below `size` whose line fits `max_width`."""
    while True:
        f = font(locale, bold, size)
        if draw.textlength(text, font=f, **text_opts(locale)) <= max_width or size <= 24:
            return f
        size -= 2


def wrap(draw, text, locale, f, max_width):
    """The iPhone headline's lines: the "|" breaks, then word wrap for anything still too wide."""
    out = []
    for part in text.replace("¦", "|").split("|"):
        out += _wrap(draw, part, locale, f, max_width)
    return out


def _wrap(draw, text, locale, f, max_width):
    words, lines, line = text.split(" "), [], ""
    for w in words:
        trial = f"{line} {w}".strip()
        if draw.textlength(trial, font=f, **text_opts(locale)) <= max_width:
            line = trial
        else:
            lines.append(line)
            line = w
    lines.append(line)
    return lines


def framed(capture: Image.Image, width: int, height: int) -> tuple[Image.Image, Image.Image]:
    """The capture scaled into width × height (keeping its shape), with a white rounded frame.
    Returns (framed image, its shadow), both RGBA and the same size."""
    scale = min(width / capture.width, height / capture.height)
    cw, ch = round(capture.width * scale), round(capture.height * scale)
    border = max(10, round(cw * 0.007))
    radius = round(cw * 0.028)
    w, h = cw + border * 2, ch + border * 2
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    plate = Image.new("L", (w, h), 0)
    ImageDraw.Draw(plate).rounded_rectangle((0, 0, w - 1, h - 1), radius=radius + border, fill=255)
    out.paste(Image.new("RGBA", (w, h), (255, 255, 255, 255)), (0, 0), plate)
    shot = capture.convert("RGB").resize((cw, ch), Image.LANCZOS)
    mask = Image.new("L", (cw, ch), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, cw - 1, ch - 1), radius=radius, fill=255)
    out.paste(shot, (border, border), mask)
    shadow = Image.new("RGBA", (w, h), (40, 30, 80, 0))
    shadow.putalpha(plate.point(lambda v: 70 if v else 0))
    return out, shadow


def paste_with_shadow(canvas: Image.Image, img: Image.Image, shadow: Image.Image, x: int, y: int):
    pad = 60
    blur = Image.new("RGBA", (shadow.width + pad * 2, shadow.height + pad * 2), (0, 0, 0, 0))
    blur.paste(shadow, (pad, pad))
    blur = blur.filter(ImageFilter.GaussianBlur(26))
    canvas.alpha_composite(blur, (x - pad, y - pad + 18))
    canvas.alpha_composite(img, (x, y))


def mascot(name: str, height: int) -> Image.Image:
    m = Image.open(ART / f"{name}.png").convert("RGBA")
    m = m.crop(m.getbbox())
    return m.resize((round(m.width * height / m.height), height), Image.LANCZOS)


def build_ipad(locale, n, capture, title, feature, mascot_name, side):
    W, H = SIZES["ipad"]
    canvas = Image.open(ART / f"store-bg-{n}-ipad.jpg").convert("RGBA").resize((W, H))
    draw = ImageDraw.Draw(canvas)
    ink, sub_ink = INKS.get(n, (INK, SUB_INK))
    title, feature = title.replace("|", " "), feature.replace("|", " ").replace("¦", "  ·  ")
    # headline band: y 0–17%
    tf = fit_font(draw, title, locale, True, 132, W * 0.84)
    draw.text((W / 2, H * 0.072), title, font=tf, fill=ink, anchor="mm", **text_opts(locale))
    ff = fit_font(draw, feature, locale, False, 64, W * 0.8)
    draw.text((W / 2, H * 0.138), feature, font=ff, fill=sub_ink, anchor="mm", **text_opts(locale))
    # capture window: x 7–93%, y 19–96%
    img, shadow = framed(capture, round(W * 0.86), round(H * 0.77))
    x, y = round((W - img.width) / 2), round(H * 0.19 + (H * 0.77 - img.height) / 2)
    paste_with_shadow(canvas, img, shadow, x, y)
    if mascot_name:
        m = mascot(mascot_name, round(H * 0.3))
        mx = 24 if side == "left" else W - m.width - 24
        canvas.alpha_composite(m, (mx, H - m.height - 18))
    return canvas


def build_iphone(locale, n, capture, title, feature, mascot_name, side):
    W, H = SIZES["iphone"]
    canvas = Image.open(ART / f"store-bg-{n}-iphone.jpg").convert("RGBA").resize((W, H))
    draw = ImageDraw.Draw(canvas)
    ink, sub_ink = INKS.get(n, (INK, SUB_INK))
    rtl = locale.startswith("ar")
    # headline panel: x 0–30%. Title stacked, feature below, mascot at the bottom.
    panel_w = W * 0.3
    cx = panel_w / 2 + 10
    tf = font(locale, True, 104)
    lines = wrap(draw, title, locale, tf, panel_w - 110)
    while len(lines) > title.count("|") + 1 or len(lines) > 3:
        tf = font(locale, True, tf.size - 4)
        lines = wrap(draw, title, locale, tf, panel_w - 110)
    y = H * (0.13 if mascot_name else 0.3)
    line_h = tf.size * (1.25 if rtl else 1.12)
    for line in lines:
        draw.text((cx, y), line, font=tf, fill=ink, anchor="mt", **text_opts(locale))
        y += line_h
    ff = font(locale, False, 50)
    while len(wrap(draw, feature, locale, ff, panel_w - 90)) > feature.count("|") + feature.count("¦") + 1 and ff.size > 36:
        ff = font(locale, False, ff.size - 2)
    for line in wrap(draw, feature, locale, ff, panel_w - 90):
        y += 6
        draw.text((cx, y + 18), line, font=ff, fill=sub_ink, anchor="mt", **text_opts(locale))
        y += ff.size * (1.3 if rtl else 1.2)
    if mascot_name:
        m = mascot(mascot_name, round(H * 0.42))
        if m.width > panel_w - 40:
            m = m.resize((round(panel_w - 40), round(m.height * (panel_w - 40) / m.width)), Image.LANCZOS)
        canvas.alpha_composite(m, (round(cx - m.width / 2), H - m.height - 26))
    # capture window: x 32–97%, y 7–93%
    img, shadow = framed(capture, round(W * 0.65), round(H * 0.86))
    x = round(W * 0.32 + (W * 0.65 - img.width) / 2)
    y = round(H * 0.07 + (H * 0.86 - img.height) / 2)
    paste_with_shadow(canvas, img, shadow, x, y)
    return canvas


def contact_sheet(paths, out, cols):
    thumbs = [Image.open(p).convert("RGB") for p in paths]
    w = 900
    h = round(thumbs[0].height * w / thumbs[0].width)
    rows = (len(thumbs) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * w + (cols + 1) * 20, rows * h + (rows + 1) * 20), (236, 238, 244))
    for i, t in enumerate(thumbs):
        sheet.paste(t.resize((w, h), Image.LANCZOS), (20 + (i % cols) * (w + 20), 20 + (i // cols) * (h + 20)))
    sheet.save(out, quality=86)


def main():
    for locale, captions in CAPTIONS.items():
        for device, builder in (("iphone", build_iphone), ("ipad", build_ipad)):
            out_dir = HERE / locale / device
            out_dir.mkdir(parents=True, exist_ok=True)
            written = []
            for (name, n, mascot_name, side), (title, feature) in zip(FRAMES, captions):
                capture = Image.open(CAPTURES / device / f"{name}.png")
                img = builder(locale, n, capture, title, feature, mascot_name, side).convert("RGB")
                assert img.size == SIZES[device], (img.size, device)
                path = out_dir / f"{name}.png"
                img.save(path, optimize=True)
                written.append(path)
                print(path.relative_to(HERE))
            contact_sheet(written, HERE / f"contact-{locale}-{device}.jpg", 2 if device == "iphone" else 3)


if __name__ == "__main__":
    main()

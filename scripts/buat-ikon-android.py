"""Generate ikon + splash Android dari out/ikon-512.png.

Ikon PNG tidak ikut ter-push (connector GitHub hanya teks), jadi
workflow CI menjalankan skrip ini sebelum Gradle. Lokal pun bisa:
    pnpm build:native && python3 scripts/buat-ikon-android.py
Butuh Pillow (pip install pillow).
"""
from PIL import Image, ImageDraw

src = Image.open("out/ikon-512.png").convert("RGBA")
sizes = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}
for folder, size in sizes.items():
    img = src.resize((size, size), Image.LANCZOS)
    img.save(f"android/app/src/main/res/{folder}/ic_launcher.png")
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size, size), fill=255)
    rnd = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    rnd.paste(img, (0, 0))
    rnd.putalpha(mask)
    rnd.save(f"android/app/src/main/res/{folder}/ic_launcher_round.png")
    src.resize((size * 2, size * 2), Image.LANCZOS).save(
        f"android/app/src/main/res/{folder}/ic_launcher_foreground.png"
    )

splash = [
    ("drawable-port-mdpi", 320, 480), ("drawable-port-hdpi", 480, 800),
    ("drawable-port-xhdpi", 720, 1280), ("drawable-port-xxhdpi", 960, 1600),
    ("drawable-port-xxxhdpi", 1280, 1920), ("drawable-land-mdpi", 480, 320),
    ("drawable-land-hdpi", 800, 480), ("drawable-land-xhdpi", 1280, 720),
    ("drawable-land-xxhdpi", 1600, 960), ("drawable-land-xxxhdpi", 1920, 1280),
    ("drawable", 480, 800),
]
for folder, w, h in splash:
    canvas = Image.new("RGBA", (w, h), (20, 18, 42, 255))
    logo_size = min(w, h) // 2
    logo = src.resize((logo_size, logo_size), Image.LANCZOS)
    canvas.paste(logo, ((w - logo_size) // 2, (h - logo_size) // 2), logo)
    canvas.convert("RGB").save(f"android/app/src/main/res/{folder}/splash.png")
print("ikon + splash Android dibuat")

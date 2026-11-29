"""Draws the PicoDeck icon (charcoal tile with three keys) -> assets/icon.png + icon.ico"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "assets")
os.makedirs(OUT, exist_ok=True)

S = 1024
icon = Image.new("RGBA", (S, S), (0, 0, 0, 0))
d = ImageDraw.Draw(icon)
d.rounded_rectangle([48, 48, S - 48, S - 48], radius=200, fill=(32, 32, 34, 255))
d.rounded_rectangle([48, 48, S - 48, S - 48], radius=200, outline=(58, 58, 62, 255), width=10)

keys = [(372, 214, 652, 384), (372, 427, 652, 597), (372, 640, 652, 810)]
fills = [(61, 139, 253, 255), (236, 236, 236, 255), (236, 236, 236, 255)]
for k, f in zip(keys, fills):
    d.rounded_rectangle(k, radius=40, fill=f)

icon.resize((512, 512), Image.LANCZOS).save(os.path.join(OUT, "icon.png"))
icon.save(os.path.join(OUT, "icon.ico"), sizes=[(16, 16), (24, 24), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
print("icon written to", os.path.abspath(OUT))

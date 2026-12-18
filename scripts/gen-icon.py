"""えのきろくのアプリアイコン・スプラッシュ・favicon を作るスクリプト。

オレンジの背景に、少し傾いた画用紙と、クレヨンの虹と太陽。
外部の画像や AI 生成物は使っていない（自作素材）。
使い方: python3 scripts/gen-icon.py
"""
import math
import random

from PIL import Image, ImageDraw, ImageFilter

S = 1024
TOP, BOTTOM = (254, 169, 89), (242, 107, 58)
RAINBOW = [(236, 72, 88), (250, 150, 45), (250, 205, 55), (90, 182, 91), (60, 160, 225), (140, 105, 225)]


def gradient(size):
    im = Image.new('RGB', (size, size))
    d = ImageDraw.Draw(im)
    for y in range(size):
        t = y / (size - 1)
        d.line([(0, y), (size, y)], fill=tuple(round(a + (b - a) * t) for a, b in zip(TOP, BOTTOM)))
    return im


def card():
    """画用紙（虹と太陽を描いてから傾ける）"""
    w, h = 720, 560
    k = 3  # 大きく描いて縮める（線をなめらかに）
    im = Image.new('RGBA', (w * k, h * k), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w * k - 1, h * k - 1], radius=26 * k, fill=(255, 252, 246, 255))
    rnd = random.Random(7)
    cx, cy = 340 * k, 500 * k
    for i, col in enumerate(RAINBOW):
        r = (285 - i * 33) * k
        for p in range(2):  # クレヨンらしく少しずらして2回
            pts = []
            for n in range(61):
                a = math.pi + math.pi * n / 60
                rr = r + rnd.uniform(-3, 3) * k
                pts.append((cx + rr * math.cos(a), cy + rr * 0.9 * math.sin(a)))
            d.line(pts, fill=col, width=(28 - p * 7) * k, joint='curve')
            for x, y in (pts[0], pts[-1]):
                rad = (14 - p * 3) * k
                d.ellipse([x - rad, y - rad, x + rad, y + rad], fill=col)
    sx, sy, sr = 590 * k, 118 * k, 52 * k
    d.ellipse([sx - sr, sy - sr, sx + sr, sy + sr], fill=(255, 196, 30))
    for i in range(10):
        a = i * math.pi / 5 + 0.15
        d.line([(sx + (sr + 18 * k) * math.cos(a), sy + (sr + 18 * k) * math.sin(a)),
                (sx + (sr + 46 * k) * math.cos(a), sy + (sr + 46 * k) * math.sin(a))], fill=(255, 190, 30), width=11 * k)
    im = im.resize((w, h), Image.LANCZOS)
    return im.rotate(6, resample=Image.BICUBIC, expand=True)


def icon(size=S, rounded=False):
    bg = gradient(S).convert('RGBA')
    c = card()
    x, y = (S - c.width) // 2, (S - c.height) // 2 + 10
    shadow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    alpha = c.split()[3].point(lambda v: v * 0.35)
    sh = Image.new('RGBA', c.size, (120, 40, 0, 255))
    sh.putalpha(alpha)
    shadow.paste(sh, (x + 10, y + 22), sh)
    bg = Image.alpha_composite(bg, shadow.filter(ImageFilter.GaussianBlur(18)))
    bg.paste(c, (x, y), c)
    if rounded:  # スプラッシュと favicon は角丸
        mask = Image.new('L', (S, S), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.225), fill=255)
        bg.putalpha(mask)
    return bg.resize((size, size), Image.LANCZOS)


if __name__ == '__main__':
    icon().convert('RGB').save('assets/images/icon.png', optimize=True)  # App Store のアイコンは透明なし
    icon(512, rounded=True).save('assets/images/splash-icon.png', optimize=True)
    icon(64, rounded=True).save('assets/images/favicon.png', optimize=True)
    icon(256, rounded=True).save('site/icon.png', optimize=True)  # サポートサイト用
    print('icon・splash-icon・favicon・サイト用アイコンを書き出しました')

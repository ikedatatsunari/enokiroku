"""アプリの中の絵（空の画面・はじめての案内・Plus 画面・ウィジェット）を作るスクリプト。

見本の絵（scripts/gen-demo.py）と同じクレヨンの描き方で、背景が透明の PNG を書き出す。
外部の画像や AI 生成物は使っていない（自作素材）。
使い方: python3 scripts/gen-illust.py  →  assets/illust/*.png
"""
import importlib.util
import math
import os

from PIL import Image, ImageFilter

_spec = importlib.util.spec_from_file_location('gen_demo', os.path.join(os.path.dirname(__file__), 'gen-demo.py'))
_demo = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_demo)
Crayon = _demo.Crayon

OUT = 'assets/illust'

ORANGE = (242, 107, 58)
BLUE = (63, 167, 214)
GREEN = (91, 175, 91)
YELLOW = (255, 196, 30)
PINK = (240, 90, 140)
PURPLE = (150, 110, 225)
BROWN = (140, 85, 40)
INK = (70, 60, 50)
PAPER = (255, 253, 247)


def canvas(w, h):
    return Image.new('RGBA', (w, h), (0, 0, 0, 0))


def save(im, name, size=None):
    im = im.filter(ImageFilter.GaussianBlur(0.5))
    if size:
        im.thumbnail(size, Image.LANCZOS)
    im.save(f'{OUT}/{name}.png', optimize=True)


def sheet(c, box, tilt=0.0, fill=PAPER, edge=(215, 205, 190)):
    """少しかたむいた画用紙（四隅をずらして手描きらしく）"""
    x1, y1, x2, y2 = box
    cx, cy = (x1 + x2) / 2, (y1 + y2) / 2
    pts = []
    for x, y in [(x1, y1), (x2, y1), (x2, y2), (x1, y2)]:
        dx, dy = x - cx, y - cy
        pts.append((cx + dx * math.cos(tilt) - dy * math.sin(tilt), cy + dx * math.sin(tilt) + dy * math.cos(tilt)))
    c.d.polygon(pts, fill=fill)
    c.path(pts + [pts[0]], edge, 5, 1)
    return pts


def crayon(c, x, y, angle, length, color, width=34):
    """クレヨン1本（巻き紙・とがった先）"""
    ca, sa = math.cos(angle), math.sin(angle)
    nx, ny = -sa * width / 2, ca * width / 2

    def at(t, k=1.0):
        return (x + ca * t, y + sa * t)

    def quad(t1, t2, k1=1.0, k2=1.0):
        a, b = at(t1), at(t2)
        return [(a[0] + nx * k1, a[1] + ny * k1), (b[0] + nx * k2, b[1] + ny * k2), (b[0] - nx * k2, b[1] - ny * k2), (a[0] - nx * k1, a[1] - ny * k1)]

    body = length * 0.82
    c.d.polygon(quad(0, body), fill=color)
    tip = at(length)
    a, b = at(body)
    c.d.polygon([(a + nx * 0.8, b + ny * 0.8), tip, (a - nx * 0.8, b - ny * 0.8)], fill=color)
    light = tuple(min(255, v + 70) for v in color)
    c.d.polygon(quad(body * 0.18, body * 0.7), fill=light)
    c.line(quad(body * 0.18, body * 0.7)[:2], color, 4, 1, 1)
    c.line(quad(body * 0.18, body * 0.7)[2:], color, 4, 1, 1)
    dark = tuple(max(0, v - 60) for v in color)
    c.path(quad(0, body) + [quad(0, body)[0]], dark, 4, 1)


def star(c, cx, cy, r, color):
    pts = []
    for i in range(11):
        a = -math.pi / 2 + i * math.pi / 5
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    c.d.polygon(pts, fill=color)
    c.path(pts, tuple(max(0, v - 40) for v in color), 4, 1)


def heart(c, cx, cy, s, color):
    pts = []
    for i in range(41):
        t = i / 40 * 2 * math.pi
        x = 16 * math.sin(t) ** 3
        y = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((cx + x * s, cy - y * s))
    c.d.polygon(pts, fill=color)
    c.path(pts, tuple(max(0, v - 50) for v in color), 4, 1)


def rainbow(c, cx, cy, r, width=11):
    for k, col in enumerate([(235, 70, 60), ORANGE, YELLOW, GREEN, BLUE, PURPLE]):
        c.circle(cx, cy, r - k * width, col, width, 1, math.pi, 2 * math.pi)


def flower(c, x, y, col, s=1.0):
    c.path([(x, y + 60 * s), (x, y)], GREEN, 5)
    for i in range(5):
        a = i * 2 * math.pi / 5
        c.fill_circle(x + 18 * s * math.cos(a), y + 18 * s * math.sin(a), 13 * s, col, 5, 5)
    c.d.ellipse([x - 9 * s, y - 9 * s, x + 9 * s, y + 9 * s], fill=YELLOW)


# --- 絵 ---------------------------------------------------------------


def welcome():
    """はじめての案内：冷蔵庫に貼った絵と、クレヨン"""
    im = canvas(900, 560)
    c = Crayon(im, 11)
    pts = sheet(c, (200, 40, 640, 400), -0.05)
    c.sun(300, 130, 30)
    c.fill((360, 230, 520, 330), (250, 210, 150), 9, 6)
    c.path([(360, 230), (520, 230), (520, 330), (360, 330), (360, 230)], BROWN, 6)
    c.path([(340, 238), (440, 160), (540, 238), (340, 238)], (230, 70, 50), 7)
    x = 222
    while x < 620:  # 画用紙の中だけに草
        h = c.r.uniform(14, 30)
        c.line([(x, 372), (x + c.r.uniform(-5, 5), 372 - h)], GREEN, 4, 1, 1)
        x += c.r.uniform(7, 11)
    c.fill_circle((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2 + 6, 22, (230, 60, 60), 6, 6)
    crayon(c, 170, 470, -0.12, 230, ORANGE)
    crayon(c, 420, 500, -0.05, 230, BLUE)
    crayon(c, 650, 455, 0.1, 210, GREEN)
    star(c, 720, 110, 34, YELLOW)
    heart(c, 120, 170, 2.2, PINK)
    save(im, 'welcome', (600, 374))


def empty_gallery():
    """作品がまだないとき：重なった画用紙と虹"""
    im = canvas(640, 480)
    c = Crayon(im, 12)
    sheet(c, (150, 80, 470, 330), 0.12, fill=(250, 246, 236))
    sheet(c, (170, 110, 490, 360), -0.06)
    rainbow(c, 330, 300, 120)
    crayon(c, 380, 420, -0.35, 200, PINK, 30)
    star(c, 540, 120, 26, YELLOW)
    save(im, 'empty-gallery', (420, 315))


def empty_timeline():
    """年表がまだないとき：だんだん大きくなる子ども"""
    im = canvas(640, 480)
    c = Crayon(im, 13)
    c.path([(40, 420), (600, 420)], (150, 130, 110), 6)
    c.person(150, 280, 0.65, hair=(120, 70, 30), smile=PINK)
    c.person(320, 222, 0.92, hair=(90, 55, 30))
    c.person(500, 158, 1.22, hair=(60, 40, 20), smile=PINK)
    for x, y in ((150, 262), (320, 200), (500, 130)):
        star(c, x + 60, y, 16, YELLOW)
    save(im, 'empty-timeline', (420, 315))


def empty_calendar():
    """その日・その月の作品がないとき：カレンダーと太陽"""
    im = canvas(640, 480)
    c = Crayon(im, 14)
    sheet(c, (160, 80, 480, 420), 0.04)
    c.fill((170, 90, 470, 160), (240, 120, 90), 10, 7)
    for x in (230, 320, 410):
        c.circle(x, 85, 14, INK, 5)
    for row in range(3):
        for col in range(4):
            x, y = 205 + col * 72, 200 + row * 68
            c.path([(x, y), (x + 40, y), (x + 40, y + 40), (x, y + 40), (x, y)], (200, 190, 175), 4, 1)
    c.sun(380, 330, 26)
    flower(c, 540, 330, PINK, 1.1)
    save(im, 'empty-calendar', (420, 315))


def plus():
    """Plus 画面：ひらいた作品集ときらきら"""
    im = canvas(900, 560)
    c = Crayon(im, 15)
    cover = (110, 170, 230)
    c.d.polygon([(130, 150), (450, 190), (770, 150), (770, 470), (450, 510), (130, 470)], fill=cover)
    left = [(150, 140), (440, 180), (440, 480), (150, 445)]
    right = [(460, 180), (750, 140), (750, 445), (460, 480)]
    for page in (left, right):
        c.d.polygon(page, fill=PAPER)
        c.path(page + [page[0]], (200, 190, 175), 4, 1)
    c.path([(450, 180), (450, 495)], (150, 140, 130), 5)
    rainbow(c, 295, 390, 110, 10)
    flower(c, 560, 330, PINK, 1.0)
    flower(c, 650, 300, PURPLE, 0.85)
    c.sun(690, 225, 22)
    star(c, 110, 90, 36, YELLOW)
    star(c, 800, 70, 28, YELLOW)
    star(c, 470, 70, 22, (255, 170, 60))
    heart(c, 830, 260, 1.8, PINK)
    save(im, 'plus', (600, 374))


def first_art():
    """最初の1枚をうながすとき：画用紙にクレヨンで描きかけ"""
    im = canvas(640, 480)
    c = Crayon(im, 16)
    sheet(c, (120, 70, 470, 360), -0.08)
    c.circle(250, 210, 70, (230, 70, 90), 8, 2, 0, math.pi * 1.4)
    c.sun(390, 150, 24)
    crayon(c, 330, 330, -0.7, 220, (230, 70, 90), 32)
    star(c, 540, 380, 26, YELLOW)
    save(im, 'first-art', (420, 315))


def widget():
    """ウィジェット（作品がまだないとき）。ウィジェットは長辺360px以下でないと表示できない"""
    im = canvas(600, 600)
    c = Crayon(im, 17)
    sheet(c, (150, 110, 450, 400), -0.08)
    rainbow(c, 300, 340, 105, 10)
    crayon(c, 250, 500, -0.4, 230, ORANGE, 34)
    save(im, 'widget', (240, 240))


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    for f in (welcome, empty_gallery, empty_timeline, empty_calendar, plus, first_art, widget):
        f()
    print(f'{OUT} に7枚を書き出しました')

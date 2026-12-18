"""見本の絵（public/demo/d1〜d10.jpg）を作るスクリプト。

えのきろくのストア画像・Web デモ用に、子どもがクレヨンで描いたような絵を
プログラムで描く。外部の画像や AI 生成物は使っていない（自作素材）。
使い方: python3 scripts/gen-demo.py
"""
import math
import random

from PIL import Image, ImageDraw, ImageFilter

OUT = 'public/demo'
PAPER = (253, 251, 244)


def paper(w, h, color=PAPER, seed=0):
    rnd = random.Random(seed)
    im = Image.new('RGB', (w, h), color)
    px = im.load()
    for _ in range(w * h // 40):  # 紙のざらつき
        x, y = rnd.randrange(w), rnd.randrange(h)
        c = px[x, y]
        d = rnd.randint(-6, 3)
        px[x, y] = tuple(max(0, min(255, v + d)) for v in c)
    return im


class Crayon:
    def __init__(self, im, seed):
        self.im = im
        self.d = ImageDraw.Draw(im)
        self.r = random.Random(seed)

    def j(self, v, a=3):
        return v + self.r.uniform(-a, a)

    def line(self, pts, color, width=7, passes=2, wobble=2.5):
        """手描きらしく、少しずつずらして何度かなぞる"""
        for p in range(passes):
            q = [(self.j(x, wobble), self.j(y, wobble)) for x, y in pts]
            w = max(2, int(width * (1 - 0.25 * p)))
            self.d.line(q, fill=color, width=w, joint='curve')

    def path(self, pts, color, width=7, passes=2, step=14):
        """点の間を細かく刻んでから描く（直線がまっすぐすぎないように）"""
        out = []
        for (x1, y1), (x2, y2) in zip(pts, pts[1:]):
            n = max(1, int(math.hypot(x2 - x1, y2 - y1) / step))
            for i in range(n):
                t = i / n
                out.append((x1 + (x2 - x1) * t, y1 + (y2 - y1) * t))
        out.append(pts[-1])
        self.line(out, color, width, passes)

    def circle(self, cx, cy, r, color, width=7, passes=2, start=0.0, end=2 * math.pi, ry=None):
        ry = ry or r
        n = max(16, int(r / 3))
        pts = [(cx + r * math.cos(start + (end - start) * i / n), cy + ry * math.sin(start + (end - start) * i / n)) for i in range(n + 1)]
        self.line(pts, color, width, passes, wobble=r * 0.03 + 1.5)

    def fill(self, box, color, gap=9, width=6, angle=0.0):
        """ぬりつぶしはクレヨンの往復線で"""
        x1, y1, x2, y2 = box
        if angle == 0:
            y = y1
            while y < y2:
                self.line([(x1 + self.r.uniform(0, 8), y), (x2 - self.r.uniform(0, 8), y + self.r.uniform(-3, 3))], color, width, 1, 1.5)
                y += gap + self.r.uniform(-2, 2)
        else:
            x = x1
            while x < x2:
                self.line([(x, y1 + self.r.uniform(0, 8)), (x + self.r.uniform(-3, 3), y2 - self.r.uniform(0, 8))], color, width, 1, 1.5)
                x += gap + self.r.uniform(-2, 2)

    def fill_circle(self, cx, cy, r, color, gap=8, width=6):
        y = cy - r
        while y < cy + r:
            dx = math.sqrt(max(0, r * r - (y - cy) ** 2))
            self.line([(cx - dx + 4, y), (cx + dx - 4, y)], color, width, 1, 1.5)
            y += gap

    def sun(self, cx, cy, r=42):
        self.fill_circle(cx, cy, r, (255, 196, 30), 7, 8)
        self.circle(cx, cy, r, (250, 170, 20), 6)
        for i in range(10):
            a = i * math.pi / 5 + self.r.uniform(-0.1, 0.1)
            self.line([(cx + (r + 14) * math.cos(a), cy + (r + 14) * math.sin(a)), (cx + (r + 42) * math.cos(a), cy + (r + 42) * math.sin(a))], (250, 180, 20), 6)

    def grass(self, y, w, color=(70, 170, 70)):
        x = 0
        while x < w:
            h = self.r.uniform(18, 40)
            self.line([(x, y), (x + self.r.uniform(-6, 6), y - h)], color, 4, 1, 1)
            x += self.r.uniform(7, 12)

    def person(self, cx, top, s, hair=(90, 55, 30), face=(30, 30, 30), smile=(230, 60, 60), body=None):
        r = 30 * s
        hy = top + r
        self.circle(cx, hy, r, face, 5)
        self.circle(cx, hy - r * 0.2, r * 1.02, hair, 8, 2, math.pi * 1.1, math.pi * 1.9)
        self.d.ellipse([cx - r * 0.42 - 4, hy - r * 0.2 - 4, cx - r * 0.42 + 4, hy - r * 0.2 + 4], fill=face)
        self.d.ellipse([cx + r * 0.42 - 4, hy - r * 0.2 - 4, cx + r * 0.42 + 4, hy - r * 0.2 + 4], fill=face)
        self.circle(cx, hy + r * 0.15, r * 0.45, smile, 5, 1, math.pi * 0.2, math.pi * 0.8)
        neck = hy + r
        hip = neck + 95 * s
        self.path([(cx, neck), (cx, hip)], face, 5)
        self.path([(cx - 55 * s, neck + 35 * s), (cx + 55 * s, neck + 30 * s)], face, 5)
        self.path([(cx, hip), (cx - 30 * s, hip + 60 * s)], face, 5)
        self.path([(cx, hip), (cx + 30 * s, hip + 60 * s)], face, 5)
        if body:
            body(cx, neck, hip, s)


def save(im, n):
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    im.save(f'{OUT}/d{n}.jpg', quality=86, optimize=True)


def d1():  # かぞく
    im = paper(1200, 900, seed=1)
    c = Crayon(im, 1)
    c.sun(1000, 150)
    c.grass(760, 1200)
    c.person(300, 250, 1.9, hair=(90, 55, 30))
    c.person(600, 290, 1.7, hair=(120, 70, 30), smile=(240, 80, 120))
    c.person(880, 440, 1.15, hair=(60, 40, 20))
    save(im, 1)


def d2():  # おうち（たて）
    im = paper(900, 1200, seed=2)
    c = Crayon(im, 2)
    c.sun(160, 170)
    c.grass(1020, 900)
    brown, red = (140, 85, 40), (230, 70, 50)
    c.fill((230, 600, 670, 1000), (250, 210, 150), 10, 7)
    c.path([(230, 600), (670, 600), (670, 1000), (230, 1000), (230, 600)], brown, 7)
    c.path([(190, 610), (450, 380), (710, 610), (190, 610)], red, 8)
    y = 410
    while y < 600:  # 三角の屋根をぬる
        half = (y - 390) / 220 * 250
        c.line([(450 - half + 6, y), (450 + half - 6, y)], (240, 100, 80), 6, 1, 1.5)
        y += 10
    c.path([(400, 1000), (400, 830), (500, 830), (500, 1000)], brown, 7)
    c.path([(280, 680), (370, 680), (370, 760), (280, 760), (280, 680)], (60, 140, 220), 6)
    c.path([(530, 680), (620, 680), (620, 760), (530, 760), (530, 680)], (60, 140, 220), 6)
    for x, col in [(120, (240, 80, 120)), (780, (160, 100, 230))]:
        c.path([(x, 1010), (x, 930)], (70, 160, 70), 5)
        c.fill_circle(x, 905, 34, col, 6, 6)
        c.d.ellipse([x - 11, 894, x + 11, 916], fill=(255, 200, 40))
    save(im, 2)


def d3():  # くじら
    im = paper(1200, 900, color=(246, 249, 255), seed=3)
    c = Crayon(im, 3)
    blue = (70, 150, 225)
    for k in range(4):
        y = 700 + k * 40
        c.line([(x, y + 14 * math.sin(x / 40)) for x in range(0, 1201, 20)], (80, 160, 230), 6, 1, 1.5)
    c.fill_circle(560, 440, 190, (120, 185, 240), 9, 8)
    c.circle(560, 440, 200, blue, 8, 2, ry=170)
    c.path([(750, 430), (880, 330), (860, 450), (900, 560), (750, 470)], blue, 8)
    c.d.ellipse([440, 380, 462, 402], fill=(30, 30, 60))
    c.circle(470, 500, 45, (230, 70, 90), 6, 1, math.pi * 0.15, math.pi * 0.85)
    for a in (-0.5, -0.2, 0.1, 0.4):
        c.line([(560, 270), (560 + 70 * math.sin(a), 270 - 90 * math.cos(a))], (80, 170, 240), 6, 1)
    c.person(200, 380, 0.85, hair=(120, 70, 30), smile=(240, 80, 120))
    save(im, 3)


def d4():  # あかいくるま
    im = paper(1200, 900, seed=4)
    c = Crayon(im, 4)
    c.sun(1040, 140, 38)
    red = (225, 50, 45)
    c.fill((220, 420, 980, 600), (240, 80, 70), 10, 8)
    c.path([(220, 600), (220, 430), (380, 430), (450, 300), (760, 300), (850, 430), (980, 440), (980, 600), (220, 600)], red, 8)
    c.path([(480, 330), (600, 330), (600, 430), (420, 430), (480, 330)], (90, 170, 230), 6)
    c.path([(640, 330), (740, 330), (810, 430), (640, 430), (640, 330)], (90, 170, 230), 6)
    for x in (380, 820):
        c.fill_circle(x, 610, 70, (50, 50, 55), 7, 8)
        c.fill_circle(x, 610, 26, (190, 190, 195), 6, 6)
    for k in range(3):
        c.path([(60, 470 + k * 50), (170, 470 + k * 50)], (150, 150, 150), 5)
    c.path([(0, 690), (1200, 690)], (120, 120, 120), 6)
    save(im, 4)


def d5():  # ロケット
    im = paper(1200, 900, color=(28, 32, 78), seed=5)
    c = Crayon(im, 5)
    for _ in range(70):
        x, y = c.r.uniform(0, 1200), c.r.uniform(0, 900)
        c.d.ellipse([x - 3, y - 3, x + 3, y + 3], fill=(255, 225, 90))
    c.circle(180, 170, 70, (230, 230, 200), 6)
    c.fill_circle(180, 170, 66, (240, 240, 215), 8, 6)
    c.fill((520, 330, 680, 640), (235, 235, 245), 10, 8)
    c.path([(520, 640), (520, 330), (600, 170), (680, 330), (680, 640), (520, 640)], (150, 120, 235), 7)
    c.fill_circle(600, 400, 38, (80, 190, 250), 7, 6)
    c.circle(600, 400, 40, (60, 150, 220), 6)
    c.path([(520, 560), (450, 660), (520, 640)], (240, 90, 90), 7)
    c.path([(680, 560), (750, 660), (680, 640)], (240, 90, 90), 7)
    for x, col in [(555, (255, 140, 30)), (600, (255, 200, 40)), (645, (255, 140, 30))]:
        c.path([(x, 650), (x + c.r.uniform(-8, 8), 790)], col, 12)
    save(im, 5)


def d6():  # にじ
    im = paper(1200, 900, seed=6)
    c = Crayon(im, 6)
    cols = [(235, 70, 80), (250, 150, 40), (250, 210, 50), (90, 185, 90), (60, 160, 225), (140, 100, 220)]
    for i, col in enumerate(cols):
        r = 470 - i * 42
        c.circle(600, 760, r, col, 30, 2, math.pi, 2 * math.pi, ry=r * 0.92)
    for cx in (190, 1010):
        for dx, dy, rr in [(0, 0, 60), (-55, 20, 45), (55, 20, 45)]:
            c.fill_circle(cx + dx, 760 + dy, rr, (235, 240, 248), 7, 7)
            c.circle(cx + dx, 760 + dy, rr, (170, 190, 215), 5)
    save(im, 6)


def d7():  # おはなばたけ（たて）
    im = paper(900, 1200, color=(255, 249, 236), seed=7)
    c = Crayon(im, 7)
    c.sun(740, 160)
    c.grass(1130, 900)
    cols = [(240, 80, 100), (160, 100, 230), (250, 150, 40), (240, 90, 160), (70, 150, 230), (250, 200, 40)]
    spots = [(150, 700), (330, 640), (520, 720), (720, 660), (240, 900), (460, 880), (660, 920), (120, 1040), (800, 1020)]
    for (x, y), col in zip(spots, cols * 2):
        c.path([(x, y + 40), (x + c.r.uniform(-10, 10), 1130)], (70, 160, 70), 6)
        c.path([(x, y + 160), (x + 40, y + 130)], (70, 160, 70), 6)
        for k in range(5):
            a = k * 2 * math.pi / 5
            c.fill_circle(x + 30 * math.cos(a), y + 30 * math.sin(a), 22, col, 6, 6)
        c.fill_circle(x, y, 16, (255, 210, 40), 5, 6)
    c.path([(250, 330), (300, 300), (350, 330), (400, 300), (450, 330)], (90, 90, 90), 5)  # とり
    save(im, 7)


def d8():  # ぐるぐる
    im = paper(1200, 900, seed=8)
    c = Crayon(im, 8)
    for (cx, cy, col, turns) in [(420, 470, (60, 160, 80), 6), (640, 390, (225, 60, 60), 7), (700, 560, (60, 120, 220), 6), (930, 300, (250, 170, 30), 4)]:
        pts = []
        for i in range(turns * 40):
            t = i / 40 * 2 * math.pi
            r = 12 + i * 0.75 + c.r.uniform(-4, 4)
            pts.append((cx + r * math.cos(t) * 1.15, cy + r * math.sin(t)))
        c.line(pts, col, 7, 1, 2)
    save(im, 8)


def d9():  # わたし（ピンクのスカート）
    im = paper(1200, 900, seed=9)
    c = Crayon(im, 9)
    c.sun(1020, 150)
    c.grass(840, 1200)

    def skirt(cx, neck, hip, s):
        top, bot = hip - 30 * s, hip + 45 * s
        y = top
        while y < bot:  # 下へ広がる台形をぬる
            t = (y - top) / (bot - top)
            half = 40 * s + 50 * s * t
            c.line([(cx - half, y), (cx + half, y)], (245, 120, 170), 7, 1, 1.5)
            y += 8
        c.path([(cx - 40 * s, top), (cx + 40 * s, top), (cx + 90 * s, bot), (cx - 90 * s, bot), (cx - 40 * s, top)], (225, 80, 140), 6)

    c.person(600, 170, 2.25, hair=(60, 35, 20), smile=(240, 80, 120), body=skirt)
    for x, y in [(200, 760), (300, 790), (940, 770)]:
        c.fill_circle(x, y, 32, (245, 100, 150), 6, 6)
        c.d.ellipse([x - 10, y - 10, x + 10, y + 10], fill=(255, 210, 40))
    save(im, 9)


def d10():  # ねこ
    im = paper(1200, 900, seed=10)
    c = Crayon(im, 10)
    gray, orange = (80, 80, 80), (245, 175, 90)
    c.fill_circle(600, 470, 200, orange, 9, 9)
    c.circle(600, 470, 205, gray, 7, 2, ry=185)
    c.path([(440, 350), (450, 190), (550, 290)], gray, 7)
    c.path([(650, 290), (750, 190), (760, 350)], gray, 7)
    for x in (520, 680):
        c.d.ellipse([x - 16, 430, x + 16, 466], fill=(30, 30, 30))
    c.fill_circle(600, 510, 14, (240, 110, 130), 5, 5)
    c.circle(575, 540, 25, gray, 5, 1, 0, math.pi)
    c.circle(625, 540, 25, gray, 5, 1, 0, math.pi)
    for dy in (-20, 10, 40):
        c.path([(470, 510), (330, 500 + dy)], gray, 4)
        c.path([(730, 510), (870, 500 + dy)], gray, 4)
    save(im, 10)


if __name__ == '__main__':
    for f in (d1, d2, d3, d4, d5, d6, d7, d8, d9, d10):
        f()
    print('public/demo に10枚を書き出しました')

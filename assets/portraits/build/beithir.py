from heads import *
C = dict(a='#4a3f9a', d='#2c2766', l='#6a5cc0', h='#f2c83a')
def draw(ex):
    A = Art(); j = dict(n=0, s=10, a=18, o=40)[ex]; br = dict(n=0, s=0, a=2.6, o=1.4)[ex]; g = dict(n=.5, s=.6, a=1.4, o=1.1)[ex]; A.rim = hexc('#ffe27a'); A.rimk = 1.0
    def mk(u, a, L): k = np.clip((np.abs(a - .0 + .42 * np.sin(u / 11)) < .17 + .12 * np.sin(u / 23)).astype(np.float32), 0, 1); return cv2.GaussianBlur(k, (0, 0), 1.2), '#f0c22e'
    # 後面盤起來的一圈身體、中段、立起來的脖子；背上一排黃刺
    A.tube([(500, 470, 60), (430, 420, 62), (330, 410, 62), (230, 430, 62), (120, 470, 62), (20, 540, 60), (-40, 600, 60)], C['a'], sz=14, mark=mk)
    for x, y in ((398, 300), (412, 352), (410, 404), (392, 452)): A.horn([(x - 26, y + 10, 11), (x + 6, y - 6, 8), (x + 32, y - 32, 1)], C['h'], sz=6)
    A.tube([(520, 640, 78), (420, 560, 78), (300, 520, 78), (170, 540, 80), (40, 600, 80), (-40, 660, 80)], C['a'], sz=15, mark=mk)
    A.tube([(210, 700, 92), (270, 600, 88), (340, 500, 78), (366, 400, 66), (336, 300, 56), (272, 230, 52), (222, 190, 48)], C['a'], belly='#d9b04a', bw=(-1.0, -.2), sz=15, plates=16, mark=mk)
    # 後腦的刺冠：像往後炸開的電
    A.ox, A.oy = 226, 178; A.fx = -1; A.sc = 1.34; A.ang = dict(n=2, s=2, a=6, o=-10)[ex]
    for p in ([(0, -22, 12), (-22, -58, 9), (-58, -92, 1)], [(-12, -8, 12), (-48, -30, 8), (-96, -42, 1)], [(-14, 14, 11), (-52, 8, 8), (-96, 20, 1)], [(-10, 36, 10), (-40, 44, 7), (-70, 70, 1)], [(20, -30, 10), (12, -60, 7), (-4, -94, 1)]): A.horn(p, C['h'], sz=6)
    dragon_head(A, C, j=j, eye='#fff27a', gl=g, brow=br, tongue=ex in 'sa', sz=8.5)
    if ex in 'sn': A.pre = (j * .5, 14, 32); A.line([[128, 47], [152, 46], [166, 40]], '#e0456a', 3); A.line([[152, 46], [168, 52]], '#e0456a', 2.6); A.pre = None
    A.ox = A.oy = 0; A.fx = 1; A.sc = 1; A.ang = 0
    # 電
    rg = np.random.default_rng(4 if ex in 'ns' else 9)
    def bolt(x0, y0, x1, y1, w, n=9, amp=16, br_=True):
        t = np.linspace(0, 1, n); px, py = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t; L = np.hypot(x1 - x0, y1 - y0); o = rg.uniform(-amp, amp, n); o[0] = o[-1] = 0; px += -(y1 - y0) / L * o; py += (x1 - x0) / L * o; P = list(zip(px, py)); A.line(P, '#ffd84a', w, sm=False, a=1, glow=7); A.line(P, '#fffbe0', w * .5, sm=False)
        if br_:
            for i in range(2, n - 1, 3): a = rg.uniform(-1, 1) + np.arctan2(y1 - y0, x1 - x0); l = rg.uniform(24, 50); bolt(px[i], py[i], px[i] + np.cos(a) * l, py[i] + np.sin(a) * l, w * .55, 4, 6, False)
    if ex in 'ns': bolt(330, 60, 430, 210, 2.4); bolt(120, 330, 210, 400, 2.0, 6, 10)
    if ex == 'a': bolt(300, 40, 446, 190, 3); bolt(60, 300, 200, 410, 2.6); bolt(360, 260, 446, 330, 2.4)
    if ex == 'o': bolt(130, 232, 10, 372, 4.4, 9, 18); bolt(140, 226, 6, 262, 3, 8, 12); bolt(320, 30, 450, 170, 3); A.glow(136, 226, 20, '#fff6c0', 1)
    return A.out()
if __name__ == '__main__': sheet(draw, 'beithir')

from heads import *
def draw(ex):
    A = Art(); o = dict(n=.62, s=.78, a=.92, o=1.12)[ex]; A.rim = hexc('#ff9a7a'); A.rimk = .8; rg = np.random.default_rng(3)
    SK, DK = '#b9826f', '#8a5a52'
    # 身後拱起來的一節，與背上一根根的剛毛
    A.tube([(500, 640, 70), (470, 480, 72), (400, 400, 72), (320, 410, 70), (270, 500, 70), (250, 640, 70)], DK, sz=26, rings=True, tk=1.6)
    for t in np.linspace(0, 1, 11): x, y = 470 - t * 170, 470 - np.sin(t * np.pi) * 146 + t * 20; a = -.2 - t * 2.3; A.horn([(x, y, 6), (x + np.cos(a) * 24, y + np.sin(a) * 24, 4), (x + np.cos(a - .3) * 48, y + np.sin(a - .3) * 48, .7)], '#4a2a2c', sz=0, ink=2)
    for t in np.linspace(0, 1, 9): y = 560 - t * 330; x = 60 - np.sin(t * 2.2) * 30 + t * 34; A.horn([(x + 20, y, 7), (x - 12, y - 14, 5), (x - 40, y - 40, .7)], '#4a2a2c', sz=0, ink=2)
    A.tube([(250, 720, 158), (206, 600, 150), (172, 480, 140), (170, 370, 130), (196, 280, 126), (226, 224, 122)], SK, sz=32, rings=True, tk=2.0, belly=None)
    # 肚皮上一塊塊的疣
    for i in range(34):
        x, y, r = rg.uniform(60, 300), rg.uniform(390, 570), rg.uniform(4, 9); A.blob([[x - r, y], [x, y - r * .8], [x + r, y], [x, y + r * .8]], '#d9a68c', r=r, ink=1.3, shadow=.35)
    cx, cy = 244, 206; q = lambda r, n=40, wob=0, ph=0: [(cx + np.cos(a) * r * (1 + wob * np.sin(a * 9 + ph)), cy + np.sin(a) * r * .97 * (1 + wob * np.sin(a * 9 + ph))) for a in np.linspace(0, 2 * np.pi, n, endpoint=False)]
    R = 150; ri = 100 * o + 14
    # 唇：一圈放射皺褶
    cuts = [[(cx + np.cos(a) * (ri - 6), cy + np.sin(a) * (ri - 6) * .97), (cx + np.cos(a + .05) * (ri + R) / 2, cy + np.sin(a + .05) * (ri + R) / 2 * .97), (cx + np.cos(a) * (R - 6), cy + np.sin(a) * (R - 6) * .97)] for a in np.linspace(0, 2 * np.pi, 46, endpoint=False)]
    A.blob(q(R, 36, .018), '#cf8f7c', r=34, cuts=cuts, cw=2.4, spec=.5)
    A.blob(q(ri, 36, .01), '#8e2a34', r=22, ink=3, flat=-.8, spec=.5, shadow=0)       # 往內凹的口腔
    # 一圈圈往喉嚨縮進去的牙：外圈最長
    for k, (rr, n, l) in enumerate(((.97, 26, 31), (.74, 21, 25), (.53, 16, 19), (.34, 11, 13))):
        A.blob(q(ri * rr, 32), ['#a8343e', '#86222e', '#641722', '#420d18'][k], r=14, ink=2.2, flat=-.7, spec=.4, shadow=0)
        op = 1.0 if ex != 'a' else 1.16
        for i in range(n):
            a = i / n * 2 * np.pi + k * .13; L = l * o * op * (1 + .16 * np.sin(i * 2.7)); w = l * .30 * (.75 + .25 * o); b = ri * rr + 2; tw = .22
            P = lambda r, s, d=0: [cx + np.cos(a + d) * r - np.sin(a) * s, cy + (np.sin(a + d) * r + np.cos(a) * s) * .97]
            A.blob([P(b, -w), P(b - L * .5, -w * .72, .03), P(b - L, 0, tw * .5), P(b - L * .5, w * .72, .03), P(b, w)], '#f4e6cc', r=6, ink=1.7, sm=False, shadow=.4, spec=.6)
    A.fill(q(ri * .18, 20), '#12030a')
    if ex in 'ao': A.glow(cx, cy, 34 if ex == 'a' else 52, '#ff3a3a', .55 if ex == 'a' else .8)
    if ex == 'o':
        A.glow(cx, cy, 22, '#ffc070', .8)
    # 滴下來的唾液
    for a, l in ((1.2, 46), (1.62, 74), (2.05, 38)):
        x, y = cx + np.cos(a) * ri * .98, cy + np.sin(a) * ri * .95; A.tube([(x, y, 4), (x + 1, y + l * .5, 2), (x, y + l * .86, 2.4), (x, y + l, 3.6)], '#f0b8b0', sz=0, ink=1.6, spec=1.0)
    # 紅湖與剛孵出來的孩子
    A.fill([[-20, 556], [60, 542], [130, 556], [210, 540], [290, 556], [370, 542], [484, 554], [484, 640], [-20, 640]], '#7a1420', a=.9, ink=0); A.line([[-10, 556], [60, 543], [130, 557], [210, 541], [290, 557], [370, 543], [480, 555]], '#ff9a8a', 3)
    for x, s, f in ((372, .9, 1), (430, 1.1, -1), (330, .66, 1)):
        A.tube([(x - 18 * f * s, 600, 13 * s), (x - 10 * f * s, 550, 13 * s), (x, 516, 12 * s), (x + 14 * f * s, 500, 11 * s)], '#d99a84', sz=9 * s, rings=True, ink=2.6); X, Y = x + 20 * f * s, 497; A.fill([[X - 7 * s, Y - 8 * s], [X + 6 * s, Y - 7 * s], [X + 7 * s, Y + 7 * s], [X - 5 * s, Y + 8 * s]], '#4a0a18', ink=2)
        for a in np.linspace(0, 6.28, 7)[:-1]: A.fill([[X + np.cos(a - .3) * 7.5 * s, Y + np.sin(a - .3) * 7.5 * s], [X + np.cos(a) * 2 * s, Y + np.sin(a) * 2 * s], [X + np.cos(a + .3) * 7.5 * s, Y + np.sin(a + .3) * 7.5 * s]], '#f4e6cc', sm=False)
    return A.out()
if __name__ == '__main__': sheet(draw, 'caoranach')

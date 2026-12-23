from heads import *
C = dict(a='#c4ccd6', d='#8b97a8', l='#e6ebf0', h='#d8b878')
def leaf(A, x, y, a, l, col='#5f9a3e'):
    a = np.deg2rad(a); c, n = np.cos(a), np.sin(a); P = lambda u, v: [x + (u * c - v * n) * l, y + (u * n + v * c) * l]
    A.blob([P(0, 0), P(.35, -.3), P(.75, -.22), P(1.05, 0), P(.75, .22), P(.35, .3)], col, r=7, ink=2.2, cuts=[[P(.05, 0), P(.5, .02), P(.95, 0)]], cw=1.3, shadow=.4)
def draw(ex):
    A = Art(); j = dict(n=0, s=8, a=16, o=38)[ex]; br = dict(n=0, s=-.5, a=2.6, o=1.2)[ex]; g = dict(n=.2, s=.3, a=1.4, o=1)[ex]; A.rim = hexc('#ffd98a'); A.rimk = .85
    A.tube([(40, 470, 50), (52, 400, 52), (120, 366, 52), (210, 376, 54), (300, 420, 56), (380, 500, 58)], C['a'], sz=13)
    A.tube([(330, 690, 84), (250, 590, 84), (176, 500, 76), (146, 410, 64), (160, 316, 54), (196, 246, 48), (214, 214, 44)], C['a'], belly='#d9a83c', bw=(.1, 1.0), sz=14, plates=16)
    hd = lambda: (setattr(A, 'ox', 208), setattr(A, 'oy', 192), setattr(A, 'sc', 1.32), setattr(A, 'ang', dict(n=4, s=4, a=9, o=-6)[ex]))
    def spiral(cx, cy, r0, a0, turns, w0, w1, n=16): return [(cx + np.cos(a0 - t * turns * 2 * np.pi) * r0 * (1 - .74 * t), cy + np.sin(a0 - t * turns * 2 * np.pi) * r0 * (1 - .74 * t), w0 + (w1 - w0) * t) for t in np.linspace(0, 1, n)]
    hd(); A.tube(spiral(-6, -34, 52, np.deg2rad(16), 1.22, 17, 2), '#b99a66', sz=9, rings=True, coil=True, spec=.2)
    dragon_head(A, C, j=j, eye='#ffcf4a', gl=g, brow=br, spikes=False, sz=8, tongue=ex in 'ao', snout=.94)
    # 頸圈與捲角
    if ex in 'ns': A.pre = (j * .5, 14, 32); A.line([[120, 47], [144, 48], [158, 42]], '#d0405a', 3); A.line([[144, 48], [160, 55]], '#d0405a', 2.6); A.pre = None
    A.tube(spiral(-16, 10, 66, np.deg2rad(-42), 1.36, 22, 2.4), '#e2cda0', sz=11, rings=True, coil=True, spec=.3, tk=1.1)
    A.ox = A.oy = 0; A.sc = 1; A.ang = 0
    # 纏在頸上的藤與銀釜的釜沿
    A.tube([(84, 470, 7), (130, 452, 7), (190, 470, 7), (238, 508, 7), (262, 520, 5)], '#5a7a34', sz=0, ink=2.6)
    for x, y, a, l in ((100, 462, -120, 30), (128, 452, -60, 32), (160, 458, 70, 30), (196, 474, -50, 32), (222, 496, 100, 30), (248, 514, -20, 30)): leaf(A, x, y, a, l)
    for x, y in ((146, 446), (212, 478)): A.blob([[x - 6, y], [x, y - 7], [x + 6, y], [x, y + 7]], '#c8324a', r=6, ink=2, spec=.6)
    A.blob([[-30, 548], [60, 526], [232, 518], [404, 526], [494, 548], [494, 640], [-30, 640]], '#a8b2c0', r=22, spec=.5, sm=True)
    A.blob([[-30, 540], [60, 518], [232, 510], [404, 518], [494, 540], [494, 556], [404, 538], [232, 530], [60, 538], [-30, 556]], '#e3e8ee', r=9, spec=.7)
    for i in range(9):
        x = 28 + i * 51; y = 556 - 8 * (1 - ((x - 232) / 232) ** 2) + 4; t = np.linspace(0, 1, 26); P = [(x + np.cos(a * 11 + i) * 15 * (1 - a * .85), y + 6 + np.sin(a * 11 + i) * 15 * (1 - a * .85)) for a in t]; A.line(P, '#4a5462', 3.4); A.line([(a - .8, b - .8) for a, b in P], '#f0d08a', 1.5)
    if ex == 'o': A.flame(292, 238, 4, 172, 24, ('#3f9a5a', '#a8f08a', '#ffffff'), 8)
    if ex == 'a': A.glow(300, 214, 60, '#ffcf4a', .16)
    return A.out()
if __name__ == '__main__': sheet(draw, 'ramhorn')

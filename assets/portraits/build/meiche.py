from heads import *
SN = [dict(a='#3fa048', d='#22662e', l='#74cc62', h='#c8e07a', e='#ffe06a'), dict(a='#c8323c', d='#7e1826', l='#ee6a5a', h='#f0b86a', e='#ffd23a'), dict(a='#7a5ac8', d='#46308a', l='#a88ae8', h='#d8c8ff', e='#a8f0ff')]
def snake(A, i, x, y, ang, sc, fx, j, g, br):
    C = SN[i]; A.ox, A.oy, A.ang, A.sc, A.fx = x, y, ang, sc, fx; dragon_head(A, C, j=j, eye=C['e'], gl=g, brow=br, spikes=False, sz=9, tongue=j > 4, snout=.9)
    if j < 12: A.pre = (j * .5, 14, 32); A.line([[112, 47], [142, 48], [160, 40]], '#ff6a8a', 4); A.line([[142, 48], [160, 58]], '#ff6a8a', 3.4); A.pre = None
    A.ox = A.oy = A.ang = 0; A.sc = A.fx = 1
def feather(A, x, y, a, l, w, col):
    a = np.deg2rad(a); c, n = np.cos(a), np.sin(a); P = lambda u, v: [x + u * c * l - v * n * w, y + u * n * l + v * c * w]
    A.blob([P(0, -.2), P(.35, -.55), P(.75, -.45), P(1.02, 0), P(.75, .45), P(.35, .55), P(0, .2)], col, r=9, ink=2.4, cuts=[[P(0, 0), P(.5, .03), P(.98, 0)], [P(.3, 0), P(.45, .4)], [P(.5, 0), P(.65, .38)], [P(.4, 0), P(.55, -.4)], [P(.6, 0), P(.75, -.34)]], cw=1.2, spec=.6, shadow=.45)
def bumps(cx, cy, L):
    h = np.zeros((H, W), np.float32); X, Y = XX / S - cx, YY / S - cy
    for x, y, sx, sy, a in L:
        h += a * np.exp(-((X - x) ** 2 / (2 * sx * sx) + (Y - y) ** 2 / (2 * sy * sy)))
    return h
def strands(A, root, end, n, w, cols, rg, sp=(14, 26), bow=16, y=0):
    """一束頭髮：很多條細髮從髮根散到髮尾"""
    for i in range(n):
        t = i / max(1, n - 1) - .5; r = (root[0] + t * sp[0] + rg.normal() * 1.5, root[1] + rg.normal() * 2); e = (end[0] + t * sp[1] + rg.normal() * 6, end[1] + rg.normal() * 16); b = bow * (1 + rg.normal() * .25)
        A.tube([(*r, w * .55), (r[0] * .72 + e[0] * .28 + b, r[1] * .72 + e[1] * .28, w), (r[0] * .34 + e[0] * .66 + b * .5, r[1] * .34 + e[1] * .66, w * .8), (*e, .6)], cols[i % len(cols)], sz=0, spec=.55, ink=1.6, shadow=.35)
def draw(ex):
    A = Art(); A.rim = hexc('#ff8aa8'); A.rimk = .55; g = dict(n=.2, s=.3, a=1.4, o=1)[ex]; j = dict(n=0, s=7, a=14, o=34)[ex]; rg = np.random.default_rng(5); SKN = '#cfbcc6'; HR = ['#241e30', '#2e273c', '#1d1827']; hx, hy = 232, 172
    for s in (-1, 1): strands(A, (hx + s * 44, 110), (hx + s * 118, 372), 9, 9, HR, rg, (26, 70), s * 26); strands(A, (hx + s * 30, 100), (hx + s * 74, 350), 6, 9, HR, rg, (30, 50), s * 18)
    # 羽毛披風的外層
    for row, (y, n, l) in enumerate(((548, 7, 108), (488, 7, 104), (430, 6, 98), (376, 5, 90))):
        for s in (-1, 1):
            for i in range(n): x = 232 + s * (246 - i * 25 - row * 18); feather(A, x, y - 36 - i * (5 - row), 90 - s * (26 - i * 4), l, 38, ['#24212f', '#2b2738', '#322d42', '#3a344c'][row])
    # 頸與胸膛：鎖骨、胸肌、肋骨都做在高度圖上
    ch = bumps(232, 430, [(-50, -8, 34, 26, 7), (50, -8, 34, 26, 7), (0, 0, 5, 40, -5), (-50, 20, 34, 6, -6), (50, 20, 34, 6, -6), (-44, -56, 32, 5, 7), (44, -56, 32, 5, 7), (0, -66, 8, 8, -7), (-13, -110, 6, 38, 7), (13, -110, 6, 38, 7), (0, -120, 8, 40, -4)] + [(s * 44, 50 + k * 24, 26, 5, 4) for s in (-1, 1) for k in range(4)]); one = np.ones((H, W), np.float32)
    nk = np.clip(1 - .55 * np.exp(-((XX / S - 232) ** 2 / 1900 + (YY / S - 276) ** 2 / 700)), 0, 1).astype(np.float32)
    A.blob([[194, 240], [270, 240], [274, 326], [330, 356], [360, 410], [340, 600], [124, 600], [104, 410], [134, 356], [190, 326]], SKN, r=42, tex=(ch, nk), spec=.22)
    for s in (-1, 1):
        for k, (y0, l) in enumerate(((560, 112), (506, 112), (452, 112), (398, 112), (346, 108))):
            for i, dx in enumerate((190, 162, 134, 106, 80 - k * 3)): feather(A, 232 + s * (dx - k * 5), y0 - 40 + i * 2 - (k == 4) * (190 - dx) * -.16, 90 - s * (18 - i * 7), l, 38, ['#2a2636', '#312b3f', '#393248', '#423a53', '#4c4460'][k])
    # 臉：骨架全部用高度圖做出來，一次打光
    F = [(0, 0, 6, 9, 3), (0, 8, 5.5, 12, 6), (0, 22, 6.5, 8, 9), (0, 29, 8, 5.5, 9), (-10, 31, 4.5, 4.5, 5), (10, 31, 4.5, 4.5, 5), (0, 38, 12, 3, -4), (-27, -19, 17, 5.5, 7), (27, -19, 17, 5.5, 7), (0, -16, 7, 6, 2), (-27, -3, 13, 7, -7), (27, -3, 13, 7, -7), (-42, 16, 13, 8, 7), (42, 16, 13, 8, 7), (-36, 42, 10, 15, -8), (36, 42, 10, 15, -8), (0, 50, 15, 3.5, 4), (0, 62, 13, 4, 5.5), (0, 69, 14, 3, -3.5), (0, 82, 14, 8, 8), (-16, 40, 3, 9, -3), (16, 40, 3, 9, -3), (0, -56, 34, 16, 4)]
    A.blob((np.array([[-62, -50], [-38, -88], [0, -98], [38, -88], [62, -50], [62, 4], [54, 42], [36, 76], [15, 95], [-15, 95], [-36, 76], [-54, 42], [-62, 4]]) + [hx, hy]).tolist(), SKN, r=52, tex=(bumps(hx, hy, F), one), spec=.24, tk=1.15)
    L = lambda P: (np.array(P, float) + [hx, hy]).tolist()
    sk = cv2.GaussianBlur(sum(A.mask(L([[s * 10, -8], [s * 28, -20], [s * 50, -9], [s * 44, 8], [s * 26, 12], [s * 11, 6]])).astype(np.float32) for s in (-1, 1)) / 255, (0, 0), 4 * S) * .5; A.rgb = A.rgb * (1 - sk[..., None]) + hexc('#4a2c44') * sk[..., None]
    A.line(L([[-15, 32], [-8, 35], [0, 37], [8, 35], [15, 32]]), '#4a2c38', 2, a=.8)
    lid = dict(n=4.5, s=5, a=3, o=1)[ex]; tl = dict(n=1.5, s=1, a=5, o=2)[ex]
    for s in (-1, 1):
        A.fill(L([[s * 13, 1 + tl * .6], [s * 26, -11 + lid], [s * 43, -5 - tl * .5], [s * 28, 6]]), '#1a0c16', ink=1.2); A.fill(L([[s * 16, .5 + tl * .6], [s * 27, -8 + lid], [s * 39, -4 - tl * .4], [s * 28, 4.5]]), '#e6d8de')
        cx, cy = hx + 27.5 * s, hy - 2 + lid * .3; A.fill([[cx + np.cos(a) * 5.4, cy + np.sin(a) * 5.4] for a in np.linspace(0, 6.28, 14)[:-1]], '#b8304e'); A.fill([[cx - 1.5, cy], [cx, cy - 5], [cx + 1.5, cy], [cx, cy + 5]], '#14040c'); A.fill([[cx - 4, cy - 3], [cx - 1.8, cy - 4], [cx - 1.8, cy - 1.8]], '#ffffff')
        A.line(L([[s * 12, 2 + tl * .6], [s * 26, -12 + lid], [s * 45, -6 - tl * .6]]), '#120810', 3.2)
        if ex in 'ao': A.glow(cx, cy, 6, '#ff5a86', .9); A.glow(cx, cy, 18, '#ff5a86', .3)
        b = dict(n=2, s=-1, a=9, o=4)[ex]; A.blob(L([[s * 6, -19 + b], [s * 28, -31 + b * .2], [s * 54, -25 - b * .3], [s * 30, -23 + b * .3], [s * 7, -10 + b]]), '#1c1626', r=4, ink=.6, shadow=0)
    my = hy + 56
    if ex == 'o': A.fill([[hx - 18, my - 5], [hx, my - 9], [hx + 18, my - 5], [hx + 14, my + 14], [hx, my + 20], [hx - 14, my + 14]], '#2e0812', ink=2); A.fill([[hx - 14, my - 5], [hx, my - 8], [hx + 14, my - 5], [hx, my]], '#e8ded6'); A.fill([[hx - 8, my + 13], [hx, my + 8], [hx + 8, my + 13], [hx, my + 17]], '#a83a50')
    elif ex == 'a':
        A.fill([[hx - 21, my - 1], [hx - 8, my - 7], [hx + 8, my - 7], [hx + 21, my - 1], [hx + 16, my + 8], [hx, my + 5], [hx - 16, my + 8]], '#e2d6cc', ink=2); [A.line([[hx + q, my - 6], [hx + q * .95, my + 6]], '#5a3040', 1.1, sm=False) for q in (-14, -8, -2.5, 2.5, 8, 14)]; A.line([[hx - 19, my + 1], [hx, my - .5], [hx + 19, my + 1]], '#5a3040', 1.3)
    else: up = 6 if ex == 's' else 0; A.line([[hx - 21, my + 2 - up * .3], [hx - 7, my + 1.5], [hx, my + 2.5], [hx + 7, my + 1.5], [hx + 22, my + 2 - up]], '#3a1420', 2.6)
    # 前髮與髮冠
    for s in (-1, 1): strands(A, (hx + s * 14, 84), (hx + s * 78, 258), 8, 7.5, HR, rg, (34, 40), s * 34)
    strands(A, (hx - 4, 80), (hx - 34, 150), 4, 6, HR, rg, (16, 22), -9); strands(A, (hx + 8, 80), (hx + 20, 140), 3, 5.5, HR, rg, (10, 16), 8)
    for i, x in enumerate((180, 206, 232, 258, 284)): k = abs(i - 2) / 2; y = 82 + k * k * 18; A.horn([(x, y + 8, 6), (x + (i - 2) * 4, y - 12, 4.4), (x + (i - 2) * 9, y - 34 + k * 6, .7)], '#d8cdb8', sz=5, ink=2)
    A.tube([(166, 112, 5.5), (196, 92, 5.5), (232, 85, 5.5), (268, 92, 5.5), (298, 112, 5.5)], '#8a6ab8', sz=5, rings=True, ink=2.2)
    A.fill([[232, 400], [250, 414], [262, 434], [246, 458], [232, 474], [216, 456], [202, 436], [213, 414]], '#4a0a20', ink=3); A.glow(232, 432, 16, '#ff4a7a', 1.0); A.glow(232, 432, 46 if ex in 'ao' else 34, '#ff4a7a', .5 if ex in 'ao' else .3)
    up = dict(n=0, s=0, a=-8, o=-14)[ex]
    A.tube([(222, 436, 15), (176, 466, 21), (110, 470, 23), (62, 430, 23), (52, 370, 21), (74, 326, 18), (92, 314, 16)], SN[0]['a'], belly='#d8e8a0', bw=(.1, 1.0), sz=9, plates=9)
    A.tube([(244, 436, 15), (292, 470, 21), (356, 472, 23), (404, 430, 23), (412, 366, 21), (386, 322, 18), (368, 312, 16)], SN[2]['a'], belly='#e4d8ff', bw=(-1.0, -.1), sz=9, plates=9)
    A.tube([(230, 440, 16), (216, 490, 23), (178, 530, 25), (130, 536, 23), (104, 516, 19), (96, 500, 16)], SN[1]['a'], belly='#ffd08a', bw=(.1, 1.0), sz=9, plates=9)
    b2 = 2 if ex in 'ao' else 0; snake(A, 0, 84, 300 + up, -4, .62, -1, j * .9, g, b2); snake(A, 2, 380, 298 + up, -4, .62, 1, j, g, b2); snake(A, 1, 104, 486, 12, .62, -1, j * 1.1, g, b2)
    return A.out()
if __name__ == '__main__': sheet(draw, 'meiche')

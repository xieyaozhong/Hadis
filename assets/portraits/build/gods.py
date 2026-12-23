from people import *
from items import knot
# 六位後來現身的神明：正面半身像，四種表情
def leaf(A, x, y, a, l, w, col, ink=2.0):
    r = np.deg2rad(a); c, n = np.cos(r), np.sin(r); A.blob([[x + (u * c * l - v * n * w), y + (u * n * l + v * c * w)] for u, v in ((0, 0), (.3, -.5), (.65, -.42), (1, 0), (.65, .42), (.3, .5))], col, r=6, ink=ink, spec=.5, cuts=[[[x, y], [x + c * l * .9, y + n * l * .9]]], cw=1.1, shadow=.4)
def oak(A, x, y, a, l, col, ink=2.2):
    r = np.deg2rad(a); c, n = np.cos(r), np.sin(r); Q = [(0, -.05), (.16, -.2), (.26, -.12), (.38, -.36), (.52, -.16), (.68, -.32), (.8, -.12), (1, 0), (.8, .12), (.68, .32), (.52, .16), (.38, .36), (.26, .12), (.16, .2), (0, .05)]
    A.blob([[x + (u * c - v * n) * l, y + (u * n + v * c) * l] for u, v in Q], col, r=6, ink=ink, spec=.45, cuts=[[[x, y], [x + c * l * .92, y + n * l * .92]]], cw=1.2, shadow=.4)
def star(A, x, y, r, col='#ffffff', k=1.0):
    A.glow(x, y, r * 1.5, col, .5 * k, True); A.fill([[x, y - r], [x + r * .2, y - r * .2], [x + r, y], [x + r * .2, y + r * .2], [x, y + r], [x - r * .2, y + r * .2], [x - r, y], [x - r * .2, y - r * .2]], col, sm=False)
def ringpts(x, y, r, n=40, ry=None): return [[x + np.cos(t) * r, y + np.sin(t) * (ry or r)] for t in np.linspace(0, 6.283, n + 1)]
def torc(A, x, y, rx, ry, w=11, col='#e8bc4a', gap=.42):
    t = np.linspace(np.pi / 2 + gap, np.pi * 2.5 - gap, 30); A.tube([(x + np.cos(a) * rx, y + np.sin(a) * ry, w) for a in t], col, sz=8, rings=True, ink=3, spec=.95, coil=True)
    for a in (t[0], t[-1]): X, Y = x + np.cos(a) * rx, y + np.sin(a) * ry; A.blob([[X - w * 1.5, Y], [X, Y - w * 1.5], [X + w * 1.5, Y], [X, Y + w * 1.5]], '#f2cc62', r=w * 1.3, ink=3, spec=1.1); spiral(A, X, Y, w * .95, 1.6)
def beard(A, hx, hy, HR, rg, L=130, n=9, sp=(60, 86)):
    strands(A, (hx - 22, hy + 74), (hx - 44, hy + 74 + L), n, 11, HR, rg, sp, -20); strands(A, (hx + 22, hy + 74), (hx + 44, hy + 74 + L), n, 11, HR, rg, sp, 20); strands(A, (hx, hy + 78), (hx, hy + 88 + L), 7, 11, HR, rg, (42, 46), 3)
def stache(A, hx, hy, col):
    for s in (-1, 1): A.tube([(hx + s * 2, hy + 43, 6), (hx + s * 20, hy + 47, 8.5), (hx + s * 40, hy + 62, 6), (hx + s * 54, hy + 84, 1)], col, sz=0, ink=2.0, spec=.5)
def bmouth(A, hx, hy, ex):
    if ex in 'oa': d = 18 if ex == 'o' else 8; A.fill([[hx - 15, hy + 54], [hx, hy + 50], [hx + 15, hy + 54], [hx + 12, hy + 54 + d], [hx, hy + 60 + d], [hx - 12, hy + 54 + d]], '#2a0a10', ink=2); A.fill([[hx - 12, hy + 54], [hx, hy + 51.5], [hx + 12, hy + 54], [hx, hy + 58]], '#f2ead8')
    elif ex == 's': A.line([[hx - 18, hy + 54], [hx, hy + 61], [hx + 18, hy + 54]], '#1a0a0c', 3)

def cerridwen(ex):
    A = Art(); A.rim = hexc('#b6f05a'); A.rimk = .85; rg = np.random.default_rng(31); HR = ['#3a2450', '#2c1a40', '#4a3064', '#241636']; hx, hy = 236, 188; SK = '#c9b4b0'
    # 煙：從大釜冒上來，在身後繞成三道
    for i, (x, d, c) in enumerate(((70, 34, '#6ab03a'), (398, -30, '#6ab03a'), (118, -26, '#8a5ac8'))):
        P = [(x + np.sin(t * 2.4 + i) * d * (.35 + t * .42), 590 - t * 178) for t in np.linspace(0, 3, 20)]; A.line(P, c, 20 - i * 4, a=.34, glow=16); A.line([(a + 5, b) for a, b in P], c, 9, a=.5, glow=6); A.line(P, '#d8ffa0' if i < 2 else '#d8b8ff', 3, a=.75, glow=4)
    for s in (-1, 1): strands(A, (hx + s * 44, 112), (hx + s * 140, 500), 12, 12, HR, rg, (30, 110), s * 48)
    neck(A, hx, hy + 24, SK, 30, 130, 372)
    A.blob([[34, 480], [92, 412], [164, 384], [204, 424], [236, 470], [270, 424], [310, 384], [376, 412], [436, 480], [448, 600], [20, 600]], '#46306a', r=40, spec=.4, cuts=[[[150, 396], [136, 480], [116, 590]], [[96, 424], [84, 500], [70, 590]], [[322, 396], [336, 480], [352, 590]], [[376, 424], [392, 500], [400, 590]]], cw=3)
    for s in (-1, 1): A.tube([(hx + s * 78, 388, 13), (hx + s * 40, 424, 13), (hx, 474, 12)], '#5f8a3a', sz=7, ink=3, tk=.9)
    # 三滴靈感的胸飾
    A.blob([[hx, 446], [hx + 26, 474], [hx, 506], [hx - 26, 474]], '#e0b44a', r=14, ink=3.2, spec=.9); 
    for a in (-90, 30, 150): r = np.deg2rad(a); X, Y = hx + np.cos(r) * 9, 477 + np.sin(r) * 9; A.blob([[X, Y - 8], [X + 5, Y + 1], [X, Y + 6], [X - 5, Y + 1]], '#a8f04a', r=5, ink=1.4, spec=1.0); A.glow(X, Y, 8, '#c8ff6a', .6)
    A.oy = 26
    face(A, hx, hy, ex, SK, '#8ae03a', fem=True, brow='#2a1838', lip='#6a3a7a', glow='#b8ff5a')
    for s in (-1, 1): A.line([[hx + s * 34, hy + 16], [hx + s * 38, hy + 30], [hx + s * 34, hy + 44]], '#7ac83a', 2.4, a=.8, glow=2); A.fill(ringpts(hx + s * 34, hy + 10, 2.4, 8), '#a8f04a')   # 臉頰的綠色紋
    A.fill([[hx, hy - 70], [hx + 6, hy - 60], [hx, hy - 48], [hx - 6, hy - 60]], '#a8f04a', ink=1.4); A.glow(hx, hy - 60, 12, '#b8ff5a', .5)
    for s in (-1, 1): strands(A, (hx + s * 20, 92), (hx + s * 100, 330), 8, 10, HR, rg, (40, 34), s * 58)
    strands(A, (hx + 30, 90), (hx + 92, 340), 3, 8, ['#d8d0e0', '#c0b4cc'], rg, (8, 12), 54)   # 一綹白髮
    # 草藥冠：艾草、毒菇、莓果
    for i, a in enumerate(np.linspace(-168, -12, 11)): r = np.deg2rad(a); leaf(A, hx + np.cos(r) * 62, 116 + np.sin(r) * 34, a + (-16 if i % 2 else 16), 44 if i % 2 else 36, 15, '#5f9a3c' if i % 3 else '#83b850')
    for x, y, q in ((hx - 38, 92, 1), (hx + 44, 94, .85)): A.tube([(x, y + 6, 4 * q), (x, y - 10 * q, 4 * q)], '#e8dcc8', sz=0, ink=2); A.blob([[x - 15 * q, y - 9 * q], [x - 9 * q, y - 22 * q], [x, y - 26 * q], [x + 9 * q, y - 22 * q], [x + 15 * q, y - 9 * q], [x, y - 6 * q]], '#8a4ac8', r=9, ink=2.4, spec=.7); [A.fill(ringpts(x + u * q, y + v * q, 2.4 * q, 8), '#e8d8ff') for u, v in ((-6, -14), (2, -19), (7, -13))]
    for x, y in ((hx - 6, 82), (hx + 8, 80), (hx + 1, 71)): A.blob(ringpts(x, y, 6, 8)[:-1], '#2a1838', r=6, ink=1.8, spec=1.1)
    A.oy = 0
    # 前景：釜緣與長杓
    A.blob([[86, 556], [160, 538], [236, 532], [312, 538], [386, 556], [398, 600], [74, 600]], '#3c3644', r=16, ink=4, spec=.6); knot(A, 96, 376, 572, 7, 9, '#c9973a', 3.4)
    A.tube([(404, 600, 8), (386, 520, 8), (356, 440, 7)], '#7a5030', sz=0, ink=2.8, spec=.5); A.blob([[334, 428], [356, 418], [382, 426], [378, 450], [356, 458], [338, 450]], '#8a8494', r=13, ink=3, spec=.8); A.blob([[340, 430], [358, 423], [376, 429], [358, 437]], '#9be04a', r=6, ink=1.6, spec=1.0); A.glow(358, 428, 18, '#b8ff5a', .8, True)
    for x, y in ((348, 474), (360, 496), (352, 520)): A.blob([[x, y - 8], [x + 5, y + 2], [x, y + 7], [x - 5, y + 2]], '#a8f04a', r=5, ink=1.6, spec=1.1)
    if ex in 'ao': A.glow(236, 560, 60, '#9be04a', .5)
    return A.out()

def cernunnos(ex):
    A = Art(); A.rim = hexc('#ffdf9a'); A.rimk = .8; rg = np.random.default_rng(41); HR = ['#5a3a20', '#6e4828', '#4a2e1a', '#7a5a34']; hx, hy = 232, 226; SK = '#c49a74'
    # 鹿角：主幹往外張開，四個分岔，掛著兩只頸環
    for s in (-1, 1):
        A.tube([(hx + s * 34, 150, 15), (hx + s * 66, 112, 14), (hx + s * 112, 92, 12), (hx + s * 150, 56, 9), (hx + s * 160, 6, 2)], '#b8925c', sz=8, rings=True, tk=.5, ink=3.4, spec=.35)
        for P in ([(74, 108, 10), (70, 66, 7), (88, 26, 1.5)], [(116, 90, 9), (118, 52, 6), (104, 12, 1.5)], [(144, 66, 7), (182, 58, 5), (206, 30, 1.2)], [(98, 96, 8), (134, 116, 5), (172, 112, 1.2)]): A.tube([(hx + s * x, y, r) for x, y, r in P], '#c8a26a', sz=7, rings=True, tk=.45, ink=2.8, spec=.35)
        X = hx + s * 146; A.tube([(X + np.cos(t) * 17, 146 + np.sin(t) * 20, 5.5) for t in np.linspace(-2.0, 3.6, 18)], '#e8bc4a', sz=5, rings=True, ink=2.4, spec=1.0, coil=True)
    for s in (-1, 1): strands(A, (hx + s * 46, 150), (hx + s * 124, 470), 11, 12, HR, rg, (30, 90), s * 44)
    neck(A, hx, hy, SK, 42, 176, 400)
    # 毛皮披肩
    for row, (y, n) in enumerate(((556, 10), (500, 9), (450, 8))):
        for s in (-1, 1):
            for i in range(n): x = 232 + s * (218 - i * 20 - row * 14); A.tube([(x, y - 30, 14), (x + s * 5, y + 8, 11), (x + s * 9, y + 46, 1)], ['#6a4e34', '#7e6040', '#5a4029', '#8a6c48'][(i + row) % 4], sz=0, ink=2.1, spec=.3)
    face(A, hx, hy, ex, SK, '#e0a83a', brow='#4a2e1a', w=1.05, glow='#ffd76a')
    for s in (-1, 1): A.line([[hx + s * 20, hy + 14], [hx + s * 38, hy + 20], [hx + s * 52, hy + 12]], '#3e7a3e', 4, a=.75); A.line([[hx + s * 22, hy + 24], [hx + s * 38, hy + 30], [hx + s * 50, hy + 23]], '#3e7a3e', 3, a=.6)
    spiral(A, hx, hy - 62, 13, 2.6, '#24502a', '#6ab05a')
    beard(A, hx, hy, HR, rg, 120); stache(A, hx, hy, '#6e4828'); bmouth(A, hx, hy, ex)
    torc(A, hx, 430, 78, 44, 12)
    for s in (-1, 1): strands(A, (hx + s * 18, 130), (hx + s * 84, 300), 7, 10, HR, rg, (40, 26), s * 46)
    for i, a in enumerate(np.linspace(-164, -16, 8)): r = np.deg2rad(a); oak(A, hx + np.cos(r) * 64, 152 + np.sin(r) * 32, a + (-20 if i % 2 else 20), 44, ['#5f9a3c', '#c8862a', '#7aae48'][i % 3])
    for x, y in ((hx - 22, 118), (hx + 26, 120)): A.blob([[x - 7, y], [x, y - 5], [x + 7, y], [x + 4, y + 11], [x, y + 15], [x - 4, y + 11]], '#c89a5a', r=7, ink=2, spec=.7); A.blob([[x - 9, y], [x, y - 9], [x + 9, y], [x, y + 3]], '#6a4a2a', r=5, ink=1.8)
    if ex in 'ao':
        for s in (-1, 1): A.glow(hx + s * 146, 146, 26, '#ffd76a', .6)
    return A.out()

def ogma(ex):
    A = Art(); A.rim = hexc('#7affdc'); A.rimk = .8; rg = np.random.default_rng(51); HR = ['#c8b48a', '#b09a6e', '#dccca4', '#94805a']; hx, hy = 226, 196; SK = '#b8805a'
    # 獅皮：披在頭頂，獅臉在額上
    for s in (-1, 1): strands(A, (hx + s * 58, 100), (hx + s * 176, 400), 14, 15, ['#c8842a', '#a8641c', '#d89a3a', '#8a4e18'], rg, (40, 130), s * 60)
    neck(A, hx, hy, SK, 42, 180, 380)
    A.blob([[30, 480], [86, 412], [156, 392], [226, 440], [296, 392], [366, 412], [424, 480], [436, 600], [18, 600]], '#1f7a6c', r=40, spec=.45, cuts=[[[226, 446], [220, 590]], [[120, 420], [112, 590]], [[334, 420], [344, 590]]], cw=3)
    for s in (-1, 1): strands(A, (hx + s * 92, 376), (hx + s * 150, 590), 9, 15, ['#c8842a', '#a8641c', '#d89a3a'], rg, (56, 90), s * 14); A.tube([(hx + s * 40, 402, 11), (hx + s * 68, 440, 11), (hx + s * 84, 500, 10), (hx + s * 88, 600, 10)], '#e0b44a', sz=8, rings=True, ink=2.6, spec=.8)
    # 衣襟上的歐甘字
    A.line([[226, 456], [226, 590]], '#0c3a34', 6); A.line([[226, 456], [226, 590]], '#8affe0', 2.4, glow=3)
    for y, a, b in ((470, -1, 1), (482, -1, 1), (500, 0, 1), (512, 0, 1), (524, 0, 1), (544, -1, 0), (556, -1, 0), (574, -1, 1)): A.line([[226 + a * 22, y + (6 if a and b else 0)], [226 + b * 22, y - (6 if a and b else 0)]], '#8affe0', 3, glow=3)
    face(A, hx, hy, ex, SK, '#2fc7a0', old=True, brow='#e0d0a8', w=1.05, glow='#7affdc')
    for s in (-1, 1): 
        for k in range(3 if s < 0 else 4): A.line([[hx + s * 36, hy + 14 + k * 8], [hx + s * 52, hy + 10 + k * 8]], '#4fd8b0', 2.6, a=.85, glow=2)
    beard(A, hx, hy, HR, rg, 150, 10, (64, 104)); stache(A, hx, hy, '#dccca4'); bmouth(A, hx, hy, ex)
    # 從舌尖垂下來的金鍊
    P = smooth([(hx + 6, hy + 62), (hx + 36, hy + 120), (hx + 92, hy + 168), (hx + 160, hy + 190), (hx + 250, hy + 170)], 40, False); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); d = 0; k = 0
    while d < L[-1]:
        i = min(len(P) - 2, int(np.searchsorted(L, d))); x, y = P[i]; a = np.arctan2(*(P[min(i + 6, len(P) - 1)] - P[max(0, i - 6)])[::-1]); c, n = np.cos(a), np.sin(a); q = min(1.0, .55 + d / 160)
        if k % 2: A.blob([[x + (u * c - v * n) * q, y + (u * n + v * c) * q] for u, v in ((-10, -3), (10, -3), (10, 3), (-10, 3))], '#f2cc62', r=4, ink=2, spec=1.0)
        else: A.tube([(x + (np.cos(t) * 13 * c - np.sin(t) * 8 * n) * q, y + (np.cos(t) * 13 * n + np.sin(t) * 8 * c) * q, 3.6 * q) for t in np.linspace(0, 6.6, 18)], '#e8b83a', sz=0, ink=2, spec=1.0, coil=True)
        d += 15 * q; k += 1
    A.glow(hx + 8, hy + 64, 14, '#fff0b0', .7 if ex != 'o' else 1.0)
    # 獅頭：耳、眉、鼻
    M = [[hx - 76, 128], [hx - 66, 84], [hx - 30, 58], [hx, 52], [hx + 30, 58], [hx + 66, 84], [hx + 76, 128], [hx + 44, 122], [hx + 22, 138], [hx, 144], [hx - 22, 138], [hx - 44, 122]]
    for s in (-1, 1): A.blob([[hx + s * 46, 76], [hx + s * 62, 46], [hx + s * 86, 52], [hx + s * 82, 84], [hx + s * 64, 96]], '#b8742a', r=14, ink=3); A.blob([[hx + s * 56, 76], [hx + s * 66, 58], [hx + s * 78, 62], [hx + s * 74, 82]], '#5a3416', r=8, ink=0)
    A.blob(M, '#d0913a', r=30, ink=3.4, spec=.4, tex=(bumps(hx + A.ox, 100 + A.oy, [(0, 10, 9, 26, 9), (-26, -6, 16, 7, 7), (26, -6, 16, 7, 7), (0, 32, 13, 7, 7)]), ONE))
    for s in (-1, 1): A.fill([[hx + s * 14, 104], [hx + s * 26, 96], [hx + s * 40, 98], [hx + s * 28, 108]], '#1a0c08', ink=1.4); A.fill([[hx + s * 20, 103], [hx + s * 27, 98], [hx + s * 34, 100], [hx + s * 27, 105]], '#ffd76a'); A.fill([[hx + s * 11, 146], [hx + s * 15, 162], [hx + s * 19, 143]], '#fff3d8', ink=1.6, sm=False); A.fill([[hx + s * 30, 134], [hx + s * 34, 152], [hx + s * 39, 130]], '#fff3d8', ink=1.6, sm=False)
    A.blob([[hx - 11, 126], [hx, 122], [hx + 11, 126], [hx, 137]], '#2a1410', r=6, ink=1.6, spec=.9); strands(A, (hx, 58), (hx, 28), 5, 10, ['#a8641c', '#c8842a'], rg, (70, 110), 0)
    return A.out()

def arianrhod(ex):
    A = Art(); A.rim = hexc('#c8d4ff'); A.rimk = .95; rg = np.random.default_rng(61); HR = ['#e4e8fa', '#c8d0ee', '#f4f6ff', '#aab4dc']; hx, hy = 232, 196; SK = '#d4c8e0'
    # 身後的銀輪
    A.tube([(hx + np.cos(t) * 190, 196 + np.sin(t) * 176, 11) for t in np.linspace(0, 6.5, 60)], '#b8c4e8', sz=9, rings=True, tk=.5, ink=3, spec=1.0, coil=True); A.tube([(hx + np.cos(t) * 158, 196 + np.sin(t) * 146, 5) for t in np.linspace(0, 6.5, 50)], '#dfe6ff', sz=0, ink=2.2, spec=1.0, coil=True)
    for t in np.linspace(0, 6.283, 13)[:-1]: A.tube([(hx + np.cos(t + .13) * 70, 196 + np.sin(t + .13) * 66, 5), (hx + np.cos(t + .13) * 184, 196 + np.sin(t + .13) * 170, 6)], '#a8b4dc', sz=0, ink=2.2, spec=.9)
    for t in np.linspace(0, 6.283, 13)[:-1]: star(A, hx + np.cos(t + .39) * 174, 196 + np.sin(t + .39) * 161, 7, '#ffffff', .7)
    for s in (-1, 1): strands(A, (hx + s * 42, 116), (hx + s * 150, 600), 15, 12, HR, rg, (30, 120), s * 50)
    neck(A, hx, hy + 26, SK, 28, 128, 376)
    A.blob([[60, 480], [112, 414], [170, 390], [206, 428], [232, 452], [258, 428], [294, 390], [352, 414], [404, 480], [420, 600], [44, 600]], '#2c3278', r=38, spec=.55, cuts=[[[168, 402], [156, 480], [140, 590]], [[296, 402], [308, 480], [324, 590]], [[116, 424], [102, 590]], [[348, 424], [362, 590]]], cw=3)
    for x, y, r in ((120, 470, 5), (146, 530, 7), (96, 552, 4), (186, 500, 4), (340, 466, 6), (316, 540, 5), (368, 520, 7), (282, 494, 4), (232, 560, 5), (204, 566, 3), (268, 574, 3)): star(A, x, y, r, '#e8ecff', .8)
    A.tube([(118, 420, 8), (172, 396, 8), (206, 432, 8), (232, 456, 8), (258, 432, 8), (292, 396, 8), (346, 420, 8)], '#dfe6ff', sz=7, rings=True, ink=2.6, spec=1.0)
    A.tube([(hx + np.cos(t) * 21, 478 + np.sin(t) * 21, 2 + 7 * np.sin((t - 2.2) / 4.9 * np.pi)) for t in np.linspace(2.2, 7.1, 22)], '#ffffff', sz=0, ink=2.4, spec=1.0, coil=True); A.glow(hx, 478, 26, '#c8d4ff', .6)
    A.oy = 28
    face(A, hx, hy, ex, SK, '#8a9aff', fem=True, brow='#b8c0e0', lip='#a878b0', glow='#c8d4ff')
    A.tube([(hx + np.cos(t) * 11, hy - 58 + np.sin(t) * 11, .8 + 3.6 * np.sin((t - .5) / 5.2 * np.pi)) for t in np.linspace(.5, 5.7, 16)], '#ffffff', sz=0, ink=1.6, spec=1.0, coil=True)
    for s in (-1, 1): [A.fill(ringpts(hx + s * (34 + k * 6), hy + 14 + k * 5, 2.2 - k * .4, 8), '#ffffff') for k in range(3)]
    for s in (-1, 1): strands(A, (hx + s * 18, 92), (hx + s * 102, 420), 8, 10, HR, rg, (34, 34), s * 62)
    # 北冕座：七顆星圍成的半圈
    A.tube([(hx + np.cos(np.deg2rad(a)) * 72, 128 + np.sin(np.deg2rad(a)) * 40, 5) for a in np.linspace(-176, -4, 20)], '#dfe6ff', sz=5, rings=True, ink=2.4, spec=1.0)
    for i, a in enumerate(np.linspace(-168, -12, 7)): r = np.deg2rad(a); q = [8, 10, 12, 19, 12, 10, 8][i]; x, y = hx + np.cos(r) * 74, 120 + np.sin(r) * 48; A.tube([(x, y + 6, 3), (x, y - 4, 2)], '#c8d0ee', sz=0, ink=1.6); star(A, x, y - 6, q, '#ffffff', 1.0)
    A.oy = 0
    if ex in 'ao': A.glow(hx, 100, 90, '#a8b4ff', .5)
    return A.out()

def nuada(ex):
    A = Art(); A.rim = hexc('#eaf4ff'); A.rimk = .9; rg = np.random.default_rng(71); HR = ['#4a4854', '#5c5a68', '#3a3844', '#6e6c7a']; hx, hy = 222, 200; SK = '#d0a488'
    # 立在身前的劍（柄在右下）
    for s in (-1, 1): strands(A, (hx + s * 44, 118), (hx + s * 112, 400), 10, 12, HR, rg, (28, 74), s * 32)
    neck(A, hx, hy, SK, 40, 176, 384)
    A.line([[hx - 38, hy + 116], [hx, hy + 126], [hx + 38, hy + 116]], '#8a3a34', 5, a=.9); A.line([[hx - 38, hy + 115], [hx, hy + 125], [hx + 38, hy + 115]], '#f0c4a8', 1.6)   # 頸上那道疤
    A.blob([[14, 480], [70, 412], [140, 390], [176, 424], [170, 600], [0, 600]], '#33507a', r=36, spec=.4, cuts=[[[104, 406], [92, 490], [84, 590]], [[56, 436], [40, 590]], [[146, 402], [140, 590]]], cw=3)
    A.blob([[150, 420], [186, 398], [222, 424], [262, 398], [310, 412], [330, 600], [150, 600]], '#8c98ac', r=34, spec=.9, cuts=[[[222, 430], [226, 590]], [[160, 470], [222, 486], [320, 462]], [[158, 520], [224, 536], [326, 512]], [[158, 566], [226, 580], [328, 560]]], cw=2.8)
    knot(A, 168, 306, 452, 7, 7, '#e8bc4a', 3.6)
    # 銀臂：肩甲、上臂、手肘、握劍的手
    A.blob([[276, 420], [312, 376], [366, 372], [410, 400], [422, 452], [398, 484], [338, 482], [292, 462]], '#d4deea', r=32, ink=3.6, spec=1.0, cuts=[[[292, 444], [346, 414], [416, 430]], [[300, 462], [352, 440], [410, 460]]], cw=3); spiral(A, 356, 402, 17, 2.8, '#3a4456', '#ffffff')
    A.tube([(388, 470, 30), (402, 530, 28), (394, 600, 27)], '#b8c4d4', sz=20, rings=True, tk=1.6, ink=3.4, spec=1.0)
    for x, y in ((372, 486), (418, 482), (376, 536), (424, 536), (376, 580), (418, 584)): A.blob(ringpts(x, y, 5, 8)[:-1], '#f2cc62', r=5, ink=1.6, spec=1.1)
    face(A, hx, hy, ex, SK, '#6a9ad8', brow='#3a3844', w=1.03, glow='#d8ecff')
    A.line([[hx + 34, hy - 30], [hx + 40, hy - 6], [hx + 36, hy + 22]], '#8a4438', 3); A.line([[hx + 33, hy - 31], [hx + 39, hy - 7], [hx + 35, hy + 21]], '#f4d0b8', 1.1)
    strands(A, (hx - 18, hy + 78), (hx - 26, hy + 138), 7, 8, HR, rg, (54, 40), -12); strands(A, (hx + 18, hy + 78), (hx + 26, hy + 138), 7, 8, HR, rg, (54, 40), 12); strands(A, (hx, hy + 84), (hx, hy + 148), 6, 8, HR, rg, (34, 18), 0); stache(A, hx, hy, '#5c5a68'); bmouth(A, hx, hy, ex)
    for s in (-1, 1): strands(A, (hx + s * 16, 104), (hx + s * 80, 250), 7, 9, HR, rg, (38, 24), s * 40)
    # 銀冠
    A.tube([(hx - 68, 134, 11), (hx - 40, 112, 12), (hx, 104, 12), (hx + 40, 112, 12), (hx + 68, 134, 11)], '#dfe8f4', sz=0, ink=3, spec=1.0); knot(A, hx - 58, hx + 58, 113, 4, 9, '#8a98b0', 2)
    for x, y, h in ((hx - 56, 112, 30), (hx - 30, 98, 42), (hx, 92, 58), (hx + 30, 98, 42), (hx + 56, 112, 30)): A.blob([[x - 9, y], [x - 4, y - h * .5], [x, y - h], [x + 4, y - h * .5], [x + 9, y]], '#eef4fc', r=8, ink=2.6, spec=1.1)
    A.blob([[hx - 11, 98], [hx, 82], [hx + 11, 98], [hx, 116]], '#4a8ae0', r=9, ink=2.4, spec=1.2); A.glow(hx, 98, 14, '#a8d8ff', .5)
    if ex in 'ao': A.glow(356, 402, 60, '#ffffff', .5)
    return A.out()

def birdie(A, x, y, d, q, c='#ff9ac8', up=1):
    A.blob([[x - d * 30 * q, y + 2 * q], [x - d * 46 * q, y - 4 * q], [x - d * 44 * q, y + 9 * q], [x - d * 24 * q, y + 11 * q]], c, r=6, ink=2.2); A.blob([[x - d * 28 * q, y + 2 * q], [x - d * 6 * q, y - 11 * q], [x + d * 16 * q, y - 9 * q], [x + d * 20 * q, y + 3 * q], [x + d * 4 * q, y + 14 * q], [x - d * 18 * q, y + 13 * q]], c, r=14 * q, ink=2.6, spec=.6, col2=('#ffffff', y - 4 * q, y + 16 * q))
    A.blob(ringpts(x + d * 20 * q, y - 10 * q, 11 * q, 10)[:-1], c, r=11 * q, ink=2.6, spec=.7); A.blob([[x + d * 29 * q, y - 13 * q], [x + d * 40 * q, y - 9 * q], [x + d * 29 * q, y - 6 * q]], '#ffcf5a', r=4, sm=False, ink=1.8); A.fill(ringpts(x + d * 23 * q, y - 12 * q, 2.4 * q, 8), '#1a0a14')
    for k, (u, v) in enumerate(((-14, -44), (-26, -34), (-34, -20))): A.blob([[x - d * 2 * q, y - 4 * q], [x + d * (u * .4 - 2) * q, y + up * v * .8 * q], [x + d * u * q, y + up * v * q], [x + d * (u * .75) * q, y + up * v * .35 * q]], ['#ffd0e6', '#ffb8d8', c][k], r=7, ink=2.0, spec=.5)
def blossom(A, x, y, r, c='#ffd0e4', m='#ffcf5a'):
    for t in np.linspace(0, 6.283, 6)[:-1] - 1.57: X, Y = x + np.cos(t) * r * .62, y + np.sin(t) * r * .62; A.blob([[X + np.cos(t + b) * r * k, Y + np.sin(t + b) * r * k] for b, k in ((0, .55), (1.0, .46), (2.2, .44), (3.14, .5), (-2.2, .44), (-1.0, .46))], c, r=r * .4, ink=1.8, spec=.5)
    A.blob(ringpts(x, y, r * .26, 8)[:-1], m, r=5, ink=1.4, spec=.9)
def aengus(ex):
    A = Art(); A.rim = hexc('#ffc8e0'); A.rimk = .85; rg = np.random.default_rng(81); HR = ['#eab84a', '#f6d070', '#d49a34', '#ffe08a']; hx, hy = 234, 206; SK = '#eec4a4'
    def curls(L, r0):
        for x, y, d in L: A.tube([(x + np.cos(d * t) * r0 * (1 - t / 9), y + np.sin(d * t) * r0 * (1 - t / 9), 9.5 - t * 1.1) for t in np.linspace(0, 6.4, 20)], HR[int(rg.integers(4))], sz=0, ink=2.0, spec=.6, coil=True, shadow=.35)
    curls([(hx + s * a, b, s) for s in (-1, 1) for a, b in ((62, 130), (78, 164), (82, 202), (78, 240), (68, 276), (92, 226), (92, 184))], 21)
    neck(A, hx, hy + 14, SK, 33, 148, 382)
    # 天鵝羽披風
    for row, (y, n, l) in enumerate(((470, 8, 118), (440, 7, 104), (412, 6, 84))):
        for s in (-1, 1):
            for i in range(n): x = hx + s * (196 - i * 24 - row * 10); feather(A, x, y - (n - i) * 1.5 - i * 4, 90 - s * (18 - i * 3), l, 34, ['#ffffff', '#f4eef8', '#e8e0f0'][(i + row) % 3])
    A.blob([[hx - 62, 402], [hx, 446], [hx + 62, 402], [hx + 74, 600], [hx - 74, 600]], '#c85a92', r=30, spec=.4, cuts=[[[hx, 452], [hx, 590]]], cw=3); A.tube([(hx - 74, 394, 9), (hx - 40, 428, 9), (hx, 450, 9), (hx + 40, 428, 9), (hx + 74, 394, 9)], '#e8bc4a', sz=7, rings=True, ink=2.6, spec=.9)
    A.blob([[hx, 492], [hx - 22, 468], [hx - 14, 450], [hx, 460], [hx + 14, 450], [hx + 22, 468]], '#ff5a9a', r=12, ink=3, spec=1.1); A.glow(hx, 470, 22, '#ffc8e0', .5)
    A.oy = 12
    face(A, hx, hy, 's' if ex == 'n' else ex, SK, '#5ab0d8', fem=True, brow='#b07a2a', lip='#d87a7a', w=1.02)   # 他平常就在笑
    for s in (-1, 1): m = np.exp(-(((XX / S - hx - s * 34) / 15) ** 2 + ((YY / S - hy - 34) / 9) ** 2)) * (.55 if ex == 's' else .32); A.rgb = A.rgb * (1 - m[..., None]) + hexc('#ff8a8a') * m[..., None]
    curls([(hx - 50, 118, -1), (hx + 50, 118, 1), (hx - 26, 102, -1), (hx + 26, 102, 1), (hx, 98, 1), (hx - 40, 92, 1), (hx + 40, 92, -1), (hx - 14, 82, 1), (hx + 16, 82, -1), (hx - 58, 146, 1), (hx + 58, 146, -1)], 17)
    for x, y, r, c in ((hx - 62, 106, 15, '#ffd0e4'), (hx - 34, 84, 17, '#ffffff'), (hx, 74, 19, '#ffb0d0'), (hx + 34, 84, 17, '#ffffff'), (hx + 62, 106, 15, '#ffd0e4')): blossom(A, x, y, r, c)
    A.oy = 0
    for x, y, d, q, u in ((66, 96, 1, 1.0, 1), (402, 84, -1, 1.05, 1), (52, 262, 1, .85, 1), (418, 250, -1, .85, 1)): birdie(A, x, y, d, q, ['#ff9ac8', '#ffb0d4'][int(d > 0)], u)
    for x, y, r in ((110, 180, 6), (362, 172, 7), (92, 330, 5), (386, 326, 5)): A.fill([[x, y + r], [x - r * 1.2, y - r * .2], [x - r * .6, y - r], [x, y - r * .4], [x + r * .6, y - r], [x + r * 1.2, y - r * .2]], '#ff7ab4', ink=1.4)
    return A.out()
if __name__ == '__main__':
    import sys
    for n in sys.argv[1:] or ['cerridwen', 'cernunnos', 'ogma', 'arianrhod', 'nuada', 'aengus']: sheet(globals()[n], n)

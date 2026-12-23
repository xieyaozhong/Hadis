from gods import *
import paint, sys, os
# 新祝福與雙神祝福的立繪：464×464 的範圍作畫（y 58–522），輸出 416×416 透明圖
CX, CY = 232, 290
def new(rim='#ffcf7a', k=.7): paint.LO = 0; A = Art(); A.rim = hexc(rim); A.rimk = k; return A
def save(A, n):
    a = A.a.copy(); rgb = np.clip(A.rgb, 0, 1); g = rgb.mean(2, keepdims=True); rgb = np.clip(g + (rgb - g) * 1.14, 0, 1); im = np.dstack([rgb * a[..., None], a])[58 * S:522 * S]
    im = cv2.resize(im, (416, 416), interpolation=cv2.INTER_AREA); al = np.maximum(im[..., 3:], 1e-4); im[..., :3] /= al; im = (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8); os.makedirs('pw', exist_ok=True); cv2.imwrite(f'pw/{n}.png', cv2.cvtColor(im, cv2.COLOR_RGBA2BGRA))
R_ = lambda a: np.deg2rad(a)
def P(x, y, a, L, q=1): c, n = np.cos(R_(a)), np.sin(R_(a)); return [[x + (u * c - v * n) * q, y + (u * n + v * c) * q] for u, v in L]
def swoosh(A, x, y, r, a0, a1, w, cols, ry=None, seed=0):
    """一道彎月形的氣勁：外亮內暗，尾端散成細絲"""
    ry = ry or r; t = np.linspace(0, 1, 26); a = R_(a0 + (a1 - a0) * t); th = w * np.sin(np.pi * t ** .8) ** .8
    for k, (f, c, gl) in enumerate(((1.0, cols[0], 10), (.62, cols[1], 0), (.24, cols[2], 0))):
        o = [[x + np.cos(q) * (r - (1 - f) * h * .3), y + np.sin(q) * (ry - (1 - f) * h * .3)] for q, h in zip(a, th)]; i = [[x + np.cos(q) * (r - h * (.3 * (1 - f) + f)), y + np.sin(q) * (ry - h * (.3 * (1 - f) + f))] for q, h in zip(a, th)]
        m = cv2.GaussianBlur(A.mask(o + i[::-1], False), (0, 0), 1.2 * S).astype(np.float32) / 255
        if gl: A.add(cv2.GaussianBlur(m, (0, 0), gl * S) * .8, c)
        A.rgb = A.rgb * (1 - m[..., None]) + hexc(c) * m[..., None]; A.a = np.maximum(A.a, m)
    g = np.random.default_rng(seed)
    for _ in range(5): q0 = a0 + (a1 - a0) * g.uniform(0, .6); rr = r * g.uniform(.72, 1.12); A.line([[x + np.cos(R_(q0 + (a1 - a0) * s)) * rr, y + np.sin(R_(q0 + (a1 - a0) * s)) * rr * ry / r] for s in np.linspace(0, .34, 6)], cols[1], g.uniform(1.2, 2.6), a=.85, glow=3)
def rays(A, x, y, r0, r1, n, cols, seed=1, w=9):
    g = np.random.default_rng(seed); A.glow(x, y, r1 * .42, cols[0], .7, True)
    for i in range(n):
        a = i / n * 360 + g.uniform(-7, 7); L = r0 + (r1 - r0) * g.uniform(.55, 1); ww = w * g.uniform(.6, 1.2)
        for f, c in ((1, cols[0]), (.55, cols[1]), (.22, cols[2])): A.fill(P(x, y, a, [(r0 * .6, -ww * f), (L * (.5 + f * .5), 0), (r0 * .6, ww * f)]), c, sm=False)
def bolt(A, pts, w=7, seed=3):
    g = np.random.default_rng(seed); q = [pts[0]]
    for a, b in zip(pts[:-1], pts[1:]):
        a, b = np.array(a, float), np.array(b, float); d = b - a; n = max(2, int(np.hypot(*d) / 26)); nn = np.array([-d[1], d[0]]) / (np.hypot(*d) + 1e-6)
        for i in range(1, n + 1): q.append((a + d * i / n + nn * (g.uniform(-13, 13) if i < n else 0)).tolist())
    A.line(q, '#e0941c', w * 1.9, sm=False, glow=12); A.line(q, '#ffd84a', w * 1.3, sm=False, glow=5); A.line(q, '#fffce8', w * .55, sm=False)
    for i in range(1, len(q) - 1, 2): a = g.uniform(0, 6.28); e = [q[i], [q[i][0] + np.cos(a) * 18, q[i][1] + np.sin(a) * 18], [q[i][0] + np.cos(a + .5) * 34, q[i][1] + np.sin(a + .5) * 34]]; A.line(e, '#ffd84a', w * .5, sm=False, glow=4); A.line(e, '#fffce8', w * .22, sm=False)
def drop(A, x, y, r, c='#8ad83a', a=0, k=1): A.blob(P(x, y, a, [(0, -r * 1.7), (r * .7, -r * .3), (r * .75, r * .5), (0, r), (-r * .75, r * .5), (-r * .7, -r * .3)]), c, r=r * .9, ink=2.4, spec=1.3); A.fill(ringpts(x - r * .25, y + r * .05, r * .2, 8), '#ffffff'); (A.glow(x, y, r * 1.8, c, .35 * k, True) if k else None)
def bubble(A, x, y, r, c='#8ad83a'):
    A.glow(x, y, r * 1.25, c, .45, True); m = A.mask(ringpts(x, y, r, 28)[:-1]).astype(np.float32) / 255; d = np.hypot(XX / S - x, YY / S - y) / r; k = m * (.32 + .68 * np.clip((d - .55) / .42, 0, 1)); cc = hexc(c) * (.55 + .7 * np.clip(d, 0, 1))[..., None]; A.rgb = A.rgb * (1 - k[..., None]) + cc * k[..., None]; A.a = np.maximum(A.a, k)
    A.line(ringpts(x, y, r, 28), '#16300c' if c.startswith('#8') or c.startswith('#a') else '#241038', 2.4); A.line(ringpts(x, y, r - 2.4, 28), '#e8ffc0', 1.4, a=.8); A.line([[x + np.cos(R_(q)) * r * .68, y + np.sin(R_(q)) * r * .68] for q in np.linspace(195, 262, 6)], '#ffffff', max(2, r * .14)); A.fill(ringpts(x + r * .34, y + r * .38, r * .09, 8), '#ffffff')
def liquid(A, pts, c='#7ac83a'): A.blob(pts, c, r=12, ink=3, spec=1.2, shadow=.4)
def cauldron(A, x, y, q=1, a=0, brew='#7ac83a', metal='#463e52', gold='#e0a83a'):
    A.blob(P(x, y, a, [(-92, -40), (92, -40), (106, 10), (86, 62), (44, 92), (-44, 92), (-86, 62), (-106, 10)], q), metal, r=46 * q, ink=4, spec=.75)
    for u in (-52, 0, 52): A.blob(P(x, y, a, [(u - 11, 84 - abs(u) * .2), (u + 11, 84 - abs(u) * .2), (u + 8 + u * .16, 120), (u - 8 + u * .16, 120)], q), metal, r=9 * q, ink=3, spec=.6)
    t = np.linspace(-1, 1, 41)
    for ph in (0, np.pi): L = P(x, y, a, [(v * 94, 10 + 14 * (1 - v * v) + np.sin(v * 13 + ph) * 9) for v in t], q); A.line(L, '#3a2208', 7 * q); A.line(L, gold, 4.4 * q); A.line([(p[0] - 1, p[1] - 1) for p in L], '#ffe9a0', 1.4 * q)
    for s in (-1, 1): A.tube([(*p, 6.5 * q) for p in P(x, y, a, [(s * (106 + np.cos(k) * 17), -8 + np.sin(k) * 20) for k in np.linspace(0, 6.6, 18)], q)], gold, sz=0, ink=2.8, spec=1.0, coil=True)
    A.blob(P(x, y, a, [(-104, -42), (-60, -60), (0, -66), (60, -60), (104, -42), (60, -26), (0, -20), (-60, -26)], q), gold, r=10 * q, ink=3.6, spec=.9); A.blob(P(x, y, a, [(-88, -43), (-52, -54), (0, -58), (52, -54), (88, -43), (52, -32), (0, -28), (-52, -32)], q), brew, r=9 * q, ink=2, spec=.9); c = P(x, y, a, [(0, -44)], q)[0]; A.glow(*c, 46 * q, brew, .55, True)
def sword(A, x, y, a, L=300, w=22, blade='#d8e2ee', grip='#5a3a22', gem='#4fd8b0'):
    """尖端朝 a 的方向，(x,y)＝護手中心"""
    A.blob(P(x, y, a, [(0, -w), (L * .82, -w * .8), (L, 0), (L * .82, w * .8), (0, w)]), blade, r=w * .95, sm=False, ink=3.6, spec=1.0); A.line(P(x, y, a, [(8, 0), (L * .8, 0)]), '#56606e', 3.4); A.line(P(x, y, a, [(8, -1.6), (L * .8, -1.6)]), '#ffffff', 1.3)
    A.tube([(*p, 9) for p in P(x, y, a, [(-12, 0), (-66, 0)])], grip, sz=7, rings=True, ink=3, spec=.4); A.blob(P(x, y, a, [(-12, -46), (8, -58), (16, -44), (12, 0), (16, 44), (8, 58), (-12, 46), (-8, 0)]), '#e8b840', r=11, ink=3.6, spec=1.0); A.blob(P(x, y, a, [(-86, 0), (-76, -14), (-62, 0), (-76, 14)]), '#e8b840', r=11, ink=3.2, spec=1.0); c = P(x, y, a, [(2, 0)])[0]; A.blob(ringpts(*c, 10, 12)[:-1], gem, r=9, ink=2.4, spec=1.4)
def chain(A, pts, q=1, cols=('#e8b83a', '#f6d878')):
    p = smooth(pts, 40, False); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); d = 0; k = 0
    while d < L[-1]:
        i = min(len(p) - 2, int(np.searchsorted(L, d))); x, y = p[i]; a = np.rad2deg(np.arctan2(*(p[min(i + 6, len(p) - 1)] - p[max(0, i - 6)])[::-1]))
        if k % 2: A.blob(P(x, y, a, [(-15, -4.4), (15, -4.4), (15, 4.4), (-15, 4.4)], q), cols[1], r=5 * q, ink=2.4, spec=1.0)
        else: A.tube([(*v, 5.4 * q) for v in P(x, y, a, [(np.cos(t) * 19, np.sin(t) * 12) for t in np.linspace(0, 6.6, 20)], q)], cols[0], sz=0, ink=2.6, spec=1.0, coil=True)
        d += 22 * q; k += 1
def moon(A, x, y, r, a=0, c='#e4e8ff', gl=1):
    if gl: A.glow(x, y, r * 1.1, '#8a98ff', .5 * gl, True)
    t = np.linspace(R_(48), R_(312), 26); o = [(np.cos(q) * r, np.sin(q) * r) for q in t]; e = o[-1]; i = [(r * .42 + np.cos(q) * r * .78, np.sin(q) * r * .78) for q in np.linspace(R_(288), R_(72), 22)]; A.blob(P(x, y, a, o + i), c, r=r * .3, sm=False, ink=3.6, spec=.9, tex=(bumps(x, y, [(np.cos(q) * r * .7, np.sin(q) * r * .7, r * .08, r * .08, -r * .05) for q in (2.4, 3.2, 4.0, 3.6)]), ONE))
    p = P(x, y, a, [(np.cos(q) * r * .9, np.sin(q) * r * .9) for q in np.linspace(R_(80), R_(280), 18)]); A.line(p, '#ffffff', max(1.4, r * .03), a=.8)
def wheel(A, x, y, r, ry=None, c='#c8d2ec', n=8, a0=0):
    ry = ry or r
    for t in np.linspace(0, 6.283, n + 1)[:-1] + a0: A.tube([(x + np.cos(t) * r * .2, y + np.sin(t) * ry * .2, r * .055), (x + np.cos(t) * r * .92, y + np.sin(t) * ry * .92, r * .062)], c, sz=0, ink=2.6, spec=1.0)
    A.tube([(x + np.cos(t) * r, y + np.sin(t) * ry, r * .1) for t in np.linspace(0, 6.5, 48)], c, sz=r * .1, rings=True, tk=.5, ink=3.4, spec=1.0, coil=True); A.blob(ringpts(x, y, r * .22, 20, ry * .22)[:-1], '#8a98ff', r=r * .18, ink=3, spec=1.3); A.glow(x, y, r * .3, '#c8d4ff', .6)
def shield(A, x, y, q=1, a=0, face_='#c2ccda', edge='#e8b840', crack=False):
    L = [(0, -118), (58, -104), (98, -92), (96, -10), (62, 70), (0, 122), (-62, 70), (-96, -10), (-98, -92), (-58, -104)]; A.blob(P(x, y, a, L, q), edge, r=16 * q, ink=4.4, spec=.9); A.blob(P(x, y, a, [(u * .84, v * .85) for u, v in L], q), face_, r=34 * q, ink=3, spec=1.0)
    A.tube([(*p, 7 * q) for p in P(x, y, a, [(np.cos(t) * 40, -14 + np.sin(t) * 40) for t in np.linspace(0, 6.5, 30)], q)], edge, sz=7, rings=True, ink=2.6, spec=1.0, coil=True); c = P(x, y, a, [(0, -14)], q)[0]; A.blob(ringpts(*c, 22 * q, 18)[:-1], edge, r=18 * q, ink=2.8, spec=1.1); spiral(A, *c, 14 * q, 2.6)
    for u, v in ((-66, -74), (66, -74), (-66, 10), (66, 10), (0, 84)): p = P(x, y, a, [(u, v)], q)[0]; A.blob(ringpts(*p, 7 * q, 10)[:-1], edge, r=6 * q, ink=2, spec=1.2)
def fist(A, x, y, q=1, a=0, c='#d4deea'):
    A.tube([(*p, r * q) for p, r in zip(P(x, y, a, [(-150, 0), (-104, 0), (-62, 0)], q), (46, 42, 40))], c, sz=24, rings=True, tk=1.8, ink=4, spec=1.0); A.blob(P(x, y, a, [(-62, -52), (0, -58), (22, -40), (24, 44), (-4, 60), (-60, 50)], q), c, r=26 * q, ink=4, spec=1.0)
    for i, v in enumerate((-41, -14, 13, 38)): A.blob(P(x, y, a, [(6, v - 14), (48, v - 15), (62, v - 6), (62, v + 8), (46, v + 14), (6, v + 13)], q), c, r=13 * q, ink=3.2, spec=1.1); A.line(P(x, y, a, [(34, v - 12), (34, v + 11)], q), '#4c566a', 2.4)
    A.blob(P(x, y, a, [(-44, 38), (6, 34), (40, 44), (44, 60), (20, 70), (-34, 66)], q), c, r=14 * q, ink=3.4, spec=1.1); A.tube([(*p, 9 * q) for p in P(x, y, a, [(-66, -46), (-72, 0), (-66, 46)], q)], '#e8b840', sz=7, rings=True, ink=3, spec=1.0); p = P(x, y, a, [(-24, -8)], q)[0]; spiral(A, *p, 20 * q, 3, '#3a4456', '#ffffff')
def heart(A, x, y, q=1, a=0, c='#ff6aa8', crack=0):
    A.blob(P(x, y, a, [(0, 96), (-54, 52), (-98, -4), (-94, -56), (-56, -82), (-18, -70), (0, -42), (18, -70), (56, -82), (94, -56), (98, -4), (54, 52)], q), c, r=52 * q, ink=4.4, spec=1.0); p = P(x, y, a, [(-50, -44)], q)[0]; A.fill(P(*p, a - 30, [(-16, 0), (0, -8), (16, 0), (0, 7)], q), '#ffffff', a=.85)
def wolfhead(A, x, y, q=1, d=1, f='#8a8074', l='#d8d0c0', eye='#ffd76a', open_=1):
    fx = A.fx; A.fx = d; A.piv = (x, y); t = lambda L: [(x + u * q, y + v * q) for u, v in L]
    A.blob(t([(-96, 86), (-116, 30), (-104, -30), (-70, -72), (-26, -86), (10, -70), (0, 40), (-30, 96), (-60, 118)]), f, r=30 * q, ink=4, cuts=[t([(-84, 60), (-60, 20), (-56, -30)]), t([(-62, 90), (-38, 50), (-30, 0)]), t([(-98, 20), (-80, -20), (-60, -54)])], cw=3)
    if open_: A.fill(t([(-6, 22), (60, 12), (112, 12), (100, 40), (40, 58), (0, 60)]), '#5a0f1c', ink=2.4); A.tube([(*p, 8 * q) for p in t([(10, 48), (50, 46), (82, 36)])], '#d85a6a', sz=0, ink=2)
    A.blob(t([(-30, 40), (10, 58), (56, 58), (94, 44), (98, 54), (70, 78), (24, 90), (-20, 82)]), l, r=12 * q, ink=3.4)
    for u, h in ((22, 18), (44, 16), (64, 14), (84, 20)): A.fill(t([(u - 5, 58 - (u > 80) * 8), (u, 58 - h - (u > 80) * 8), (u + 5, 57 - (u > 80) * 8)]), '#fffbe8', sm=False, ink=1.6)
    A.blob(t([(-66, -40), (-20, -62), (30, -42), (76, -26), (118, -14), (124, 0), (112, 16), (60, 20), (10, 30), (-36, 40), (-62, 16)]), f, r=26 * q, ink=4, cuts=[t([(40, 16), (74, 8), (112, 12)]), t([(70, -20), (80, -4), (72, 8)])], cw=2.4)
    A.blob(t([(4, 20), (54, 6), (110, 4), (112, 16), (60, 21), (12, 30)]), l, r=7 * q, ink=0, shadow=0)
    for u, h in ((40, 14), (60, 13), (80, 12), (100, 24)): A.fill(t([(u - 6, 18), (u - 1, 18 + h), (u + 5, 17)]), '#fffbe8', sm=False, ink=1.6)
    A.blob(t([(104, -18), (124, -16), (128, -4), (116, 2), (104, -4)]), '#1c1418', r=9 * q, ink=2, spec=1.2)
    A.blob(t([(-70, -44), (-86, -106), (-60, -124), (-28, -74), (-26, -54)]), f, r=14 * q, ink=4); A.blob(t([(-66, -58), (-74, -98), (-60, -108), (-42, -72)]), '#3a2c2a', r=8 * q, ink=0)
    A.fill(t([(14, -20), (30, -34), (52, -22), (34, -14)]), '#120808', ink=2); A.fill(t([(19, -21), (31, -30), (46, -22), (33, -17)]), eye); A.fill(t([(31, -29), (35, -22), (32, -17), (28, -22)]), '#1a0808'); e = A.T(t([(33, -23)]))[0]; A.fx = fx; A.piv = (0, 0); A.glow(*e, 12 * q, eye, .7)
def antler(A, x, y, s, q=1, c='#c8a26a'):
    A.tube([(x + s * u * q, y + v * q, r * q) for u, v, r in ((0, 0, 13), (30, -40, 12), (72, -66, 10), (104, -108, 8), (100, -160, 1.6))], c, sz=8, rings=True, tk=.5, ink=3.2, spec=.35)
    for L in (((34, -42, 9), (24, -86, 6), (38, -122, 1.4)), ((74, -68, 8), (74, -112, 5), (58, -146, 1.2)), ((100, -98, 7), (134, -110, 4), (158, -140, 1.2))): A.tube([(x + s * u * q, y + v * q, r * q) for u, v, r in L], c, sz=7, rings=True, tk=.45, ink=2.8, spec=.35)
def horn(A, x, y, q=1, a=0):
    p = P(x, y, a, [(-118, 66), (-66, 78), (-2, 66), (58, 26), (100, -40), (112, -112)], q); A.tube([(*v, r * q) for v, r in zip(p, (7, 14, 22, 32, 43, 56))], '#b88a52', sz=0, ink=4.4, spec=.6)
    for i, r in ((1, 17), (3, 35)): n = P(x, y, a, [(-66, 78), (58, 26)], q)[0 if i == 1 else 1]; b = (8, -34)[i == 3] + a; A.tube([(*P(*n, b, [(0, v)], 1)[0], 8 * q) for v in np.linspace(-r, r, 6) * q], '#e8b840', sz=6, rings=True, ink=3, spec=1.0)
    m = P(x, y, a, [(112, -112)], q)[0]; e = P(*m, a + 14, [(np.cos(t) * 62, np.sin(t) * 22) for t in np.linspace(0, 6.283, 25)[:-1]], q); A.blob(e, '#e8b840', r=12 * q, ink=4, spec=1.0); A.fill(P(*m, a + 14, [(np.cos(t) * 48, np.sin(t) * 14) for t in np.linspace(0, 6.283, 25)[:-1]], q), '#2a160c')
    b = P(x, y, a, [(-118, 66)], q)[0]; A.blob(ringpts(*b, 14 * q, 12)[:-1], '#e8b840', r=11 * q, ink=3, spec=1.0); return m
def ice(A, x, y, a, l, w, c='#8ad0ff'): A.blob(P(x, y, a, [(0, -w), (l * .7, -w * .8), (l, 0), (l * .7, w * .8), (0, w), (-l * .16, 0)]), c, r=w * .5, sm=False, ink=3, spec=1.2); A.fill(P(x, y, a, [(0, -w * .8), (l * .7, -w * .6), (l * .94, 0), (l * .3, -w * .1)]), '#e8f8ff', a=.75, sm=False)
def wave(A, x, y, q=1, c='#2a86c8'):
    A.blob([[x + u * q, y + v * q] for u, v in ((-150, 90), (-130, 20), (-84, -44), (-10, -72), (60, -50), (88, 0), (70, 40), (34, 46), (22, 22), (40, 6), (24, -14), (-12, 4), (-18, 50), (20, 86), (90, 92), (150, 90), (120, 124), (0, 136), (-120, 124))], c, r=30 * q, ink=4, spec=.9, cuts=[[[x + u * q, y + v * q] for u, v in L] for L in (((-124, 90), (-104, 26), (-60, -28), (0, -48)), ((-92, 100), (-74, 40), (-40, -4), (0, -24)), ((-56, 108), (-46, 60), (-24, 20)))], cw=3.4)
    for u, v, r in ((-84, -46, 13), (-54, -64, 15), (-16, -76, 16), (24, -70, 15), (60, -50, 15), (84, -18, 13), (86, 14, 12), (66, 42, 11), (40, 48, 9)): A.blob(ringpts(x + u * q, y + v * q, r * q, 9)[:-1], '#eefaff', r=10 * q, ink=2.2, spec=.5)
def crown(A, x, y, q=1, c='#dfe8f4'):
    A.blob([[x + u * q, y + v * q] for u, v in ((-100, 34), (-108, -44), (-66, -6), (-44, -78), (-14, -14), (0, -104), (14, -14), (44, -78), (66, -6), (108, -44), (100, 34), (0, 52))], c, r=20 * q, sm=False, ink=4.4, spec=1.0); A.tube([(x + u * q, y + v * q, 14 * q) for u, v in ((-100, 34), (-50, 46), (0, 50), (50, 46), (100, 34))], '#e8b840', sz=0, ink=3.4, spec=1.0); knot(A, x - 88 * q, x + 88 * q, y + 45 * q, 4.5 * q, 11, '#8a5a14', 2)
    for u, v, g in ((-108, -48, '#4a8ae0'), (-44, -84, '#4a8ae0'), (0, -110, '#ffffff'), (44, -84, '#4a8ae0'), (108, -48, '#4a8ae0'), (0, 14, '#4a8ae0')): A.blob(ringpts(x + u * q, y + v * q, 11 * q, 12)[:-1], g, r=9 * q, ink=2.6, spec=1.4)
def lips(A, x, y, q=1, a=0, c='#ff4a86'):
    A.blob(P(x, y, a, [(-104, 0), (-60, -34), (-24, -48), (0, -34), (24, -48), (60, -34), (104, 0), (50, -8), (0, -2), (-50, -8)], q), c, r=20 * q, ink=4, spec=1.0); A.blob(P(x, y, a, [(-104, 0), (-50, 8), (0, 12), (50, 8), (104, 0), (64, 40), (0, 58), (-64, 40)], q), c, r=26 * q, ink=4, spec=1.2); A.line(P(x, y, a, [(-104, 0), (-50, 0), (0, 5), (50, 0), (104, 0)], q), '#5a0a2a', 5); A.fill(P(x, y, a, [(-30, 30), (0, 34), (30, 30), (0, 40)], q), '#ffffff', a=.8)
def duoring(A, c1, c2):
    """雙神祝福的底：兩種顏色的繩環各佔一半"""
    for c, a0, a1 in ((c1, 100, 262), (c2, -80, 82)): A.glow(CX + (60 if a0 < 0 else -60), CY, 96, c, .34, True); A.tube([(CX + np.cos(R_(t)) * 196, CY + np.sin(R_(t)) * 196, 11) for t in np.linspace(a0, a1, 36)], '#d8a83c', sz=10, rings=True, tk=.7, ink=3.4, spec=1.0); A.line([[CX + np.cos(R_(t)) * 178, CY + np.sin(R_(t)) * 178] for t in np.linspace(a0, a1, 30)], c, 4.4, glow=6)
    for y in (CY - 196, CY + 196): A.blob([[CX - 21, y], [CX, y - 21], [CX + 21, y], [CX, y + 21]], '#f2cc62', r=16, ink=3.4, spec=1.1, sm=False); A.blob(ringpts(CX, y, 8, 10)[:-1], '#ffffff', r=7, ink=2, spec=1.3)
G3, PU = ('#4a8a1e', '#8ad83a', '#f0ffc8'), ('#5a2a9a', '#a06ae8', '#f0e0ff')
BR, TE = ('#9a6a2a', '#e8b85a', '#fff6d8'), ('#128a72', '#4fe0b8', '#f0fff8')
MO, SI, PK = ('#4a52c8', '#a8b4ff', '#ffffff'), ('#7a8aa4', '#dce6f4', '#ffffff'), ('#c8347a', '#ff9ac8', '#fff0f8')

def cw_atk(): A = new('#b6f05a'); swoosh(A, 250, 300, 190, 120, 330, 62, G3, seed=2); sword(A, 150, 408, -46, 330, 21, '#b8d89a', gem='#8a4ac8'); [drop(A, x, y, r) for x, y, r in ((214, 372, 13), (262, 330, 15), (310, 284, 13), (352, 226, 11), (240, 420, 9), (330, 330, 8))]; return A
def cw_spc():
    A = new('#b6f05a'); rays(A, 250, 330, 60, 196, 15, G3, 4, 14); A.tube([(96, 120, 13), (150, 190, 13), (212, 262, 14)], '#7a5030', sz=9, rings=True, ink=4, spec=.5); A.blob(ringpts(92, 116, 18, 12)[:-1], '#e8b840', r=14, ink=3, spec=1.0)
    A.blob([[184, 282], [230, 244], [296, 254], [334, 300], [322, 360], [270, 392], [212, 372], [180, 328]], '#5a5266', r=36, ink=4.4, spec=.9); A.blob([[196, 292], [236, 260], [292, 268], [320, 306], [292, 330], [236, 326]], '#7ac83a', r=14, ink=3, spec=1.2); A.glow(258, 296, 54, '#c8ff6a', .6, True); [drop(A, x, y, r, a=a) for x, y, r, a in ((352, 232, 14, 40), (390, 300, 12, 90), (330, 420, 14, 160), (228, 440, 12, 190), (150, 372, 11, 240))]; bubble(A, 250, 288, 15); bubble(A, 286, 300, 10); return A
def cw_dash():
    A = new('#b6f05a'); [swoosh(A, 330, 420, r, 178, 250, 24, G3, seed=r) for r in (300, 246, 190)]; q = 1.0; x, y, a = 296, 232, 48
    A.blob(P(x, y, a, [(-20, -84), (20, -84), (20, -36), (62, 12), (64, 62), (30, 92), (-30, 92), (-64, 62), (-62, 12), (-20, -36)]), '#a8c8c0', r=30, ink=4.4, spec=1.1); A.blob(P(x, y, a, [(-54, 24), (-20, 14), (20, 30), (55, 22), (56, 60), (26, 84), (-26, 84), (-56, 60)]), '#7ac83a', r=18, ink=2, spec=1.2); A.tube([(*p, 8) for p in P(x, y, a, [(-24, -84), (24, -84)])], '#e8b840', sz=6, rings=True, ink=3, spec=1.0)
    [drop(A, u, v, r, a=e) for u, v, r, e in ((372, 156, 15, -40), (404, 120, 11, -40), (330, 150, 10, -30), (180, 398, 15, 40), (130, 430, 12, 50), (88, 452, 9, 60), (226, 420, 10, 30))]; [bubble(A, u, v, r) for u, v, r in ((282, 262, 12), (306, 238, 9), (262, 246, 8))]; return A
def cw_cast():
    A = new('#b6f05a'); A.glow(270, 420, 90, '#7ac83a', .5, True); cauldron(A, 196, 230, .98, 52); liquid(A, [[262, 214], [330, 250], [360, 320], [368, 396], [420, 432], [430, 472], [340, 496], [220, 494], [132, 474], [150, 440], [230, 424], [282, 392], [276, 320], [246, 270]]); [A.line(L, '#e0ffb0', 4, a=.8) for L in ([[290, 246], [330, 300], [336, 390], [300, 440]], [[318, 262], [348, 330], [354, 410]])]; [bubble(A, x, y, r) for x, y, r in ((206, 466, 18), (262, 472, 13), (330, 466, 20), (386, 456, 12), (300, 330, 10), (330, 370, 8))]; return A
def cw_burst():
    A = new('#b6f05a'); rays(A, CX, CY, 70, 214, 18, G3, 6, 13); [bubble(A, CX + np.cos(R_(a)) * d, CY + np.sin(R_(a)) * d, r) for a, d, r in ((20, 150, 24), (75, 160, 16), (130, 146, 26), (185, 160, 18), (235, 150, 22), (290, 160, 28), (335, 172, 14))]; bubble(A, CX, CY, 92)
    # 泡泡裡的骷髏
    A.blob([[CX, CY - 52], [CX + 44, CY - 34], [CX + 48, CY + 6], [CX + 26, CY + 24], [CX + 24, CY + 50], [CX - 24, CY + 50], [CX - 26, CY + 24], [CX - 48, CY + 6], [CX - 44, CY - 34]], '#eef4d8', r=26, ink=3.4, spec=.5); [A.fill(ringpts(CX + s * 19, CY - 4, 12, 12), '#1a2a0c', ink=1.4) for s in (-1, 1)]; [A.glow(CX + s * 19, CY - 4, 8, '#a8f04a', 1) for s in (-1, 1)]; A.fill([[CX, CY + 10], [CX + 6, CY + 22], [CX - 6, CY + 22]], '#1a2a0c', sm=False); [A.line([[CX + u, CY + 34], [CX + u, CY + 50]], '#1a2a0c', 2.4) for u in (-12, 0, 12)]; return A
def cw_brew():
    A = new('#ffe9a0'); A.glow(CX, 230, 110, '#c8ff6a', .5, True); [drop(A, x, y, r, c, k=1.6) for x, y, r, c in ((CX, 182, 44, '#ffd84a'), (146, 262, 34, '#a8f04a'), (318, 262, 34, '#c890ff'))]
    A.blob([[96, 356], [368, 356], [350, 420], [300, 456], [164, 456], [114, 420]], '#5a5266', r=44, ink=4.4, spec=.9); knot(A, 116, 348, 402, 9, 9, '#e8b840', 4); A.blob([[96, 356], [160, 338], [232, 332], [304, 338], [368, 356], [304, 372], [232, 378], [160, 372]], '#e8b840', r=8, ink=3.4, spec=1.0); A.blob([[116, 356], [170, 344], [232, 340], [294, 344], [348, 356], [294, 366], [232, 370], [170, 366]], '#7ac83a', r=8, ink=2, spec=1.0); [star(A, x, y, r, '#fff8d0', 1) for x, y, r in ((92, 190, 12), (374, 186, 14), (232, 96, 10), (70, 300, 8), (396, 296, 9))]; return A

def cn_atk(): A = new('#ffdf9a'); [swoosh(A, 200 + i * 34, 330, 200, 210, 330, 24, BR, seed=i) for i in range(3)]; wolfhead(A, 226, 300, 1.36, 1); return A
def cn_spc():
    A = new('#ffdf9a'); rays(A, CX, 250, 60, 205, 14, BR, 3, 12); [antler(A, CX + s * 26, 250, s, 1.02) for s in (-1, 1)]
    for s in (-1, 1): A.blob([[CX + s * 40, 268], [CX + s * 92, 240], [CX + s * 112, 256], [CX + s * 82, 290], [CX + s * 46, 296]], '#a87848', r=14, ink=3.6); A.blob([[CX + s * 52, 272], [CX + s * 90, 252], [CX + s * 98, 260], [CX + s * 74, 282]], '#e0b088', r=8, ink=0)
    A.blob([[CX, 226], [CX + 40, 240], [CX + 56, 290], [CX + 42, 350], [CX + 34, 420], [CX, 446], [CX - 34, 420], [CX - 42, 350], [CX - 56, 290], [CX - 40, 240]], '#b8844e', r=40, ink=4.4, spec=.4); A.blob([[CX, 236], [CX + 16, 300], [CX + 14, 380], [CX, 400], [CX - 14, 380], [CX - 16, 300]], '#e8c898', r=14, ink=0, shadow=0); A.blob([[CX - 26, 414], [CX, 404], [CX + 26, 414], [CX + 14, 436], [CX, 442], [CX - 14, 436]], '#2a1a14', r=12, ink=2, spec=1.1)
    for s in (-1, 1): A.fill([[CX + s * 24, 306], [CX + s * 40, 292], [CX + s * 50, 306], [CX + s * 38, 318]], '#120808', ink=2); A.fill([[CX + s * 30, 306], [CX + s * 40, 297], [CX + s * 46, 306], [CX + s * 38, 313]], '#ffd76a'); A.glow(CX + s * 38, 305, 14, '#ffd76a', .8)
    spiral(A, CX, 270, 15, 3, '#24502a', '#8ad06a'); return A
def cn_dash():
    A = new('#ffdf9a'); [swoosh(A, 360, 470, r, 182, 258, 26, BR, seed=r) for r in (360, 300, 236)]; x, y = 268, 268
    A.blob(P(x, y, 24, [(0, 8), (46, 26), (62, 70), (40, 100), (0, 88), (-40, 100), (-62, 70), (-46, 26)]), '#7a5a3a', r=34, ink=4.4, spec=.6); spiral(A, *P(x, y, 24, [(0, 58)])[0], 20, 3.4)
    for u, v, e in ((-76, -14, -26), (-30, -56, -8), (30, -56, 8), (76, -14, 26)): c = P(x, y, 24, [(u, v)])[0]; A.blob(P(*c, 24 + e, [(0, -36), (22, -12), (20, 22), (0, 34), (-20, 22), (-22, -12)]), '#7a5a3a', r=20, ink=4, spec=.6); A.blob(P(*c, 24 + e, [(-8, -34), (0, -66), (8, -34)]), '#fff3d8', r=6, sm=False, ink=3, spec=.9)
    for x, y, a, l in ((88, 200, 20, 40), (120, 430, -30, 44), (400, 420, 200, 36)): oak(A, x, y, a, l, '#6aa84a'); return A
def cn_cast():
    A = new('#ffdf9a'); m = horn(A, 200, 330, 1.18, 0); c = m
    for r in (40, 74, 108, 142): t = np.linspace(-112, -22, 14); A.line([[c[0] + np.cos(R_(q)) * r, c[1] + 6 + np.sin(R_(q)) * r] for q in t], '#ffe29a', 6.4 - r * .024, a=1 - r / 190, glow=7)
    for x, y, a, l in ((92, 250, -30, 50), (120, 206, 20, 40), (300, 470, 10, 46)): oak(A, x, y, a, l, '#6aa84a')
    chain(A, [(82, 392), (130, 470), (230, 476), (296, 400)], .55); return A
def cn_pack(): A = new('#ffdf9a'); A.glow(CX, 200, 120, '#e8b85a', .4, True); wolfhead(A, 130, 340, .86, -1, '#6a6258', '#b8b0a0'); wolfhead(A, 336, 340, .86, 1, '#6a6258', '#b8b0a0'); wolfhead(A, 226, 262, 1.16, 1, '#a09684', '#efe8d8', '#7affb0'); crown_ = [antler(A, 196 + s * 14, 160, s, .5) for s in (-1, 1)]; return A
def cn_thorn():
    A = new('#ffdf9a'); A.glow(CX, CY, 110, '#5a8a3a', .4, True)
    for k, r in enumerate((168, 140)):
        A.tube([(CX + np.cos(t) * (r + np.sin(t * 5 + k) * 14), CY + np.sin(t) * (r + np.sin(t * 5 + k) * 14), 12 - k * 2) for t in np.linspace(k, 6.4 + k, 50)], ['#5a4226', '#7a5a34'][k], sz=9, rings=True, tk=.5, ink=3.6, spec=.4, coil=True)
        for i in range(13): t = i / 13 * 6.283 + k * .3; rr = r + np.sin(t * 5 + k) * 14; x, y = CX + np.cos(t) * rr, CY + np.sin(t) * rr; A.blob(P(x, y, np.rad2deg(t) + (180 if (i + k) % 3 == 0 else 0) + 14, [(4, -8), (38, 0), (4, 8)]), '#e8d8a8', r=6, sm=False, ink=2.6, spec=.6)
    A.fill(ringpts(CX, CY, 100, 28), '#0e0a10', a=.92)
    for s in (-1, 1): A.fill(P(CX + s * 40, CY - 8, s * 16, [(-32, 0), (-8, -20), (30, -8 * 1), (30, 4), (0, 14)] if s > 0 else [(32, 0), (8, -20), (-30, -8), (-30, 4), (0, 14)]), '#ffd76a', ink=2); A.fill(P(CX + s * 42, CY - 7, 0, [(0, -14), (5, 0), (0, 13), (-5, 0)]), '#1a0808'); A.glow(CX + s * 40, CY - 6, 26, '#ffd76a', .8, True)
    [A.fill([[CX + u - 9, CY + 44], [CX + u, CY + 44 + h], [CX + u + 9, CY + 44]], '#fff6e0', sm=False, ink=1.8) for u, h in ((-44, 18), (-24, 34), (0, 16), (24, 34), (44, 18))]; return A

def og_atk(): A = new('#7affdc'); swoosh(A, 240, 300, 196, 118, 318, 52, TE, seed=5); sword(A, 150, 410, -46, 330, 22, gem='#ffd84a'); t = np.linspace(0, 1, 60); c, n = np.cos(R_(-46)), np.sin(R_(-46)); chain(A, [(176 + 200 * u * 1 * c - np.sin(u * 19) * 34 * n * 1, 384 + 200 * u * n * 1.0 + np.sin(u * 19) * 34 * c) for u in t[::3]], .8); return A
def og_spc():
    A = new('#7affdc'); rays(A, CX, CY, 60, 204, 12, TE, 8, 11)
    for a in range(0, 360, 60): chain(A, [(CX + np.cos(R_(a + 8 * k)) * (62 + 30 * k), CY + np.sin(R_(a + 8 * k)) * (62 + 30 * k)) for k in range(5)], .72)
    A.blob(ringpts(CX, CY, 72, 30)[:-1], '#e8b840', r=22, ink=4.4, spec=1.0); A.blob(ringpts(CX, CY, 50, 26)[:-1], '#1f8a76', r=30, ink=3, spec=1.2); lips(A, CX, CY - 2, .38, 0, '#f2cc62'); return A
def og_dash(): A = new('#7affdc'); [swoosh(A, 370, 470, r, 184, 262, 24, TE, seed=r) for r in (356, 290, 226)]; chain(A, [(80, 446), (170, 380), (230, 280), (320, 210), (372, 148)], 1.24); A.blob(P(382, 136, -46, [(-24, -20), (6, -34), (66, 0), (6, 34), (-24, 20), (-10, 0)]), '#f2cc62', r=16, sm=False, ink=4, spec=1.1); return A
def og_cast():
    A = new('#7affdc'); A.glow(CX, CY, 130, '#4fd8b0', .5, True); A.blob([[150, 492], [140, 300], [156, 150], [214, 96], [278, 112], [314, 190], [322, 340], [314, 492], [232, 506]], '#6e7a80', r=44, ink=4.6, spec=.5, cuts=[[[176, 200], [170, 330]], [[296, 260], [300, 400]]], cw=2.6)
    A.line([[232, 134], [232, 470]], '#0c3a34', 13); A.line([[232, 134], [232, 470]], '#5af0c8', 5.4, glow=9)
    for y, a, b, sl in ((158, 0, 1, 0), (176, 0, 1, 0), (194, 0, 1, 0), (226, -1, 0, 0), (244, -1, 0, 0), (276, -1, 1, 12), (296, -1, 1, 12), (330, 0, 1, 0), (348, 0, 1, 0), (366, 0, 1, 0), (384, 0, 1, 0), (416, -1, 1, 12), (442, -1, 0, 0)): L = [[232 + a * 52, y + sl], [232 + b * 52, y - sl]]; A.line(L, '#0c3a34', 12); A.line(L, '#5af0c8', 5.4, glow=8); A.line(L, '#ffffff', 1.8)
    chain(A, [(112, 420), (170, 450), (240, 440), (300, 462), (360, 424)], .8); return A
def og_share():
    A = new('#7affdc'); A.glow(CX, CY, 120, '#4fd8b0', .45, True)
    for k, (x, y) in enumerate(((CX, 208), (160, 336), (304, 336), (CX, 208))): t = np.linspace(-.6 if k == 3 else 0, 1.2 if k == 3 else 6.5, 40 if k < 3 else 14); A.tube([(x + np.cos(q) * 84, y + np.sin(q) * 84, 18) for q in t], ['#e8b83a', '#3ac8a4', '#f2cc62', '#e8b83a'][k], sz=13, rings=True, tk=.7, ink=4.4, spec=1.0, coil=True)
    A.blob(ringpts(CX, 292, 24, 14)[:-1], '#ffffff', r=20, ink=3, spec=1.3); A.glow(CX, 292, 34, '#c8fff0', .8, True); return A
def og_weak():
    A = new('#7affdc'); A.blob([[CX, 106], [CX + 84, 128], [CX + 116, 216], [CX + 104, 330], [CX + 58, 430], [CX, 466], [CX - 58, 430], [CX - 104, 330], [CX - 116, 216], [CX - 84, 128]], '#8fa8a4', r=70, ink=4.6, spec=.6, tex=(bumps(CX, CY, [(0, -20, 12, 50, 16), (-52, -56, 34, 10, 12), (52, -56, 34, 10, 12), (0, 34, 20, 12, 10)]), ONE))
    for s in (-1, 1): A.fill([[CX + s * 26, 252], [CX + s * 54, 232], [CX + s * 88, 246], [CX + s * 56, 264]], '#0c1a18', ink=2.4); A.line([[CX + s * 30, 252], [CX + s * 56, 260], [CX + s * 84, 247]], '#5af0c8', 2.6, glow=5)
    spiral(A, CX, 172, 22, 3.6, '#1a3a36', '#8affe0'); lips(A, CX, 374, .56, 0, '#6a7a78'); chain(A, [(98, 336), (170, 372), (CX, 380), (296, 372), (368, 336)], .95); chain(A, [(100, 420), (170, 384), (CX, 372), (296, 386), (366, 420)], .95); A.blob([[CX - 26, 360], [CX + 26, 360], [CX + 28, 404], [CX, 416], [CX - 28, 404]], '#e8b840', r=14, ink=4, spec=1.0); A.fill([[CX - 6, 376], [CX + 6, 376], [CX + 4, 398], [CX - 4, 398]], '#2a1a08'); return A

def ar_atk(): A = new('#c8d4ff'); swoosh(A, 250, 300, 200, 100, 320, 56, MO, seed=4); swoosh(A, 226, 290, 196, -70, 60, 38, MO, seed=9); wheel(A, 240, 286, 118, 118, n=8, a0=.2); return A
def ar_spc():
    A = new('#c8d4ff'); A.glow(CX, CY, 130, '#8a98ff', .6, True)
    for i in range(8): a = i / 8 * 360; moon(A, CX + np.cos(R_(a)) * 164, CY + np.sin(R_(a)) * 164, 38, a + 180, gl=.6)
    A.blob(ringpts(CX, CY, 96, 40)[:-1], '#e8ecff', r=80, ink=4.4, spec=.6, tex=(bumps(CX, CY, [(-30, -34, 15, 15, -11), (26, -10, 20, 20, -12), (-18, 34, 12, 12, -9), (44, 44, 9, 9, -7), (4, -60, 8, 8, -6)]), ONE)); return A
def ar_dash(): A = new('#c8d4ff'); [swoosh(A, 380, 470, r, 184, 264, 28, MO, seed=r) for r in (360, 296, 230)]; moon(A, 290, 226, 112, 200); [star(A, x, y, r) for x, y, r in ((120, 420, 13), (176, 356, 9), (86, 330, 8), (210, 440, 8))]; return A
def ar_cast(): A = new('#c8d4ff'); moon(A, 158, CY, 108, 0); moon(A, 306, CY, 108, 180); star(A, CX, CY, 42, '#ffffff', 1.4); [star(A, x, y, r) for x, y, r in ((CX, 130, 13), (CX, 450, 13))]; return A
def ar_moon():
    A = new('#c8d4ff'); A.line([[CX + np.cos(t) * 190, CY + np.sin(t) * 190] for t in np.linspace(0, 6.3, 60)], '#8a98ff', 3.4, glow=7); [star(A, CX + np.cos(R_(a)) * 190, CY + np.sin(R_(a)) * 190, r) for a, r in ((-90, 20), (-30, 10), (30, 10), (90, 14), (150, 10), (210, 10))]; moon(A, 208, CY, 146, -14)
    A.fill([[134, 268], [152, 262], [168, 270], [152, 276]], '#1a1c48'); A.line([[126, 256], [148, 246], [170, 254]], '#3a3e88', 4); A.line([[148, 336], [166, 344], [182, 334]], '#3a3e88', 4.4); wheel(A, 288, 296, 48, n=6); return A
def ar_tide(): A = new('#c8d4ff'); moon(A, 246, 196, 92, -20); wave(A, CX, 372, 1.22, '#3a54c0'); [star(A, x, y, r) for x, y, r in ((94, 160, 11), (380, 150, 13), (120, 232, 8), (396, 250, 8))]; [drop(A, x, y, r, '#8ab0ff', k=.6) for x, y, r in ((360, 320, 11), (390, 356, 8), (330, 290, 8))]; return A

def nu_atk(): A = new('#eaf4ff', .9); swoosh(A, 300, 380, 230, 176, 276, 46, SI, seed=3); swoosh(A, 330, 420, 196, 176, 270, 26, SI, seed=8); fist(A, 262, 270, 1.12, -38); return A
def nu_spc(): 
    A = new('#eaf4ff', .9); rays(A, CX + 16, 366, 60, 210, 18, SI, 5, 13); [A.blob(P(CX + 16, 372, a, [(70, -14), (118 + h, -4), (112 + h, 14), (74, 16)]), '#7a7468', r=9, sm=False, ink=3.2) for a, h in ((-170, 26), (-146, 0), (-34, 6), (-10, 30), (20, 10), (164, 12))]; fist(A, CX + 14, 288, 1.16, 90); return A
def nu_dash(): A = new('#eaf4ff', .9); [swoosh(A, 390, 470, r, 184, 262, 30, SI, seed=r) for r in (372, 308, 244)]; shield(A, 282, 250, 1.12, 16); return A
def nu_cast(): A = new('#eaf4ff', .9); rays(A, CX, 440, 40, 190, 16, SI, 7, 13); [A.add(np.exp(-((XX / S - CX) / w) ** 2) * np.clip((YY / S - 74) / 190, 0, 1) * np.clip((462 - YY / S) / 30, 0, 1) * k, c) for w, k, c in ((62, .5, '#b8ccf0'), (26, .8, '#ffffff'))]; sword(A, CX, 176, 90, 284, 28, '#eef4fc', gem='#4a8ae0'); return A
def nu_ret():
    A = new('#eaf4ff', .9); shield(A, CX, CY, 1.28, 0); rgb, al = A.rgb.copy(), A.a.copy(); B = new('#eaf4ff', .9); rays(B, CX, CY - 10, 40, 220, 18, SI, 2, 15); cuts = [0, 58, 118, 176, 232, 300, 360]
    for i in range(6):
        a0, a1 = cuts[i], cuts[i + 1]; am = R_((a0 + a1) / 2); m = B.mask([[CX, CY - 10]] + [[CX + np.cos(R_(q)) * 400, CY - 10 + np.sin(R_(q)) * 400] for q in np.linspace(a0, a1, 6)], False).astype(np.float32) / 255; dx, dy = np.cos(am) * 26 * S, np.sin(am) * 26 * S; M = np.float32([[1, 0, dx], [0, 1, dy]]); k = (al * m); k = cv2.warpAffine(k, M, (W, H)); c = cv2.warpAffine(rgb, M, (W, H)); e = cv2.dilate(k, np.ones((9, 9))); B.rgb = B.rgb * (1 - e[..., None]) + np.array([.055, .03, .05]) * e[..., None]; B.a = np.maximum(B.a, e); B.rgb = B.rgb * (1 - k[..., None]) + c * k[..., None]
    B.glow(CX, CY - 10, 44, '#ffffff', 1.0, True); return B
def nu_king(): A = new('#eaf4ff', .9); A.glow(CX, 180, 110, '#c8dcff', .5, True); shield(A, CX, 356, 1.12, 0); crown(A, CX, 206, 1.1); return A

def arrow(A, x, y, a, L): A.tube([(*p, 7) for p in P(x, y, a, [(-L, 0), (L, 0)])], '#c89a5a', sz=0, ink=3, spec=.6); A.blob(P(x, y, a, [(L - 6, -22), (L + 48, 0), (L - 6, 22), (L + 8, 0)]), '#f2cc62', r=11, sm=False, ink=3.4, spec=1.1); [A.blob(P(x, y, a, [(-L - 20, s * 30), (-L + 12, s * 4), (-L + 50, s * 4), (-L + 26, s * 30)]), '#ffffff', r=8, ink=3) for s in (-1, 1)]
def ao_atk(): A = new('#ffc8e0'); swoosh(A, 240, 300, 200, 110, 320, 44, PK, seed=3); arrow(A, CX, CY, -36, 160); heart(A, CX, 296, 1.18); A.tube([(*p, 7) for p in P(CX, CY, -36, [(-160, 0), (-78, 0)])], '#c89a5a', sz=0, ink=3, spec=.6); [heart(A, x, y, q, a) for x, y, q, a in ((370, 356, .22, 14), (96, 250, .2, -12), (330, 440, .18, 10))]; return A
def ao_spc():
    A = new('#ffc8e0'); A.glow(CX, CY, 120, '#ff9ac8', .4, True); A.blob([[136, 452], [132, 200], [150, 140], [196, 118], [214, 150], [184, 176], [180, 250], [186, 420]], '#e8b840', r=20, ink=4.4, spec=1.0); A.tube([(196, 136, 17), (250, 164, 15), (300, 150, 15), (344, 122, 19)], '#e8b840', sz=9, rings=True, ink=4, spec=1.0); A.blob([[150, 440], [250, 400], [330, 260], [344, 124], [372, 132], [366, 290], [286, 440], [196, 484], [140, 478]], '#c87a3a', r=24, ink=4.4, spec=.7)
    for i in range(8): x = 196 + i * 17; y0, y1 = 146 + np.sin(i * .5) * 12 + 8, 430 - i * 22 - i * i * 1.2; A.line([[x, y0], [x, y1]], '#ffffff', 2.6, sm=False, glow=3)
    heart(A, 344, 112, .26); spiral(A, 158, 160, 13, 3); [heart(A, x, y, q, a) for x, y, q, a in ((90, 170, .26, -16), (398, 200, .22, 14), (84, 340, .18, -8), (402, 340, .28, 10), (356, 428, .18, 0))]; return A
def ao_dash(): A = new('#ffc8e0'); [swoosh(A, 390, 470, r, 184, 262, 28, PK, seed=r) for r in (366, 300, 236)]; lips(A, 280, 246, 1.22, -16); [heart(A, x, y, q, a) for x, y, q, a in ((116, 406, .3, -20), (190, 372, .22, 10), (80, 330, .18, -10), (396, 140, .22, 16))]; return A
def ao_cast(): A = new('#ffc8e0'); A.glow(CX, CY, 110, '#ff9ac8', .4, True); swoosh(A, CX, CY, 176, 150, 330, 20, PK, seed=2); swoosh(A, CX, CY, 176, -30, 150, 20, PK, seed=4); birdie(A, 256, 312, 1, 2.35, '#ff8ac0'); birdie(A, 112, 168, 1, 1.0, '#ffb0d4'); birdie(A, 372, 164, -1, 1.0, '#ffb0d4'); birdie(A, 110, 436, 1, .9, '#ffb0d4'); return A
def ao_break():
    A = new('#ffc8e0'); rays(A, CX, CY, 60, 206, 16, PK, 9, 11); heart(A, CX, 300, 1.62); Z = [(CX + 2, 238), (CX - 30, 268), (CX + 18, 300), (CX - 24, 334), (CX + 20, 372), (CX - 6, 404), (CX, 456)]; q = Z + [(x + 16, y) for x, y in Z[::-1]]; e = A.mask(q, False).astype(np.float32) / 255; d = cv2.dilate(e, np.ones((13, 13))); A.rgb = A.rgb * (1 - d[..., None]) + np.array([.1, .02, .06]) * d[..., None]; A.rgb = A.rgb * (1 - e[..., None]) + np.array([1, .93, .97]) * e[..., None]; A.glow(CX + 4, 330, 40, '#ffffff', .5)
    for (x, y), b in zip(((CX - 28, 268), (CX + 24, 300), (CX - 22, 334), (CX + 24, 372)), ((-46, -14), (52, 12), (-44, 16), (40, 22))): A.line([[x, y], [x + b[0] * .5, y + b[1] + 6], [x + b[0], y + b[1]]], '#5a0a2a', 4, sm=False)
    [A.blob(P(x, y, a, [(-14, -10), (12, -14), (16, 8), (-8, 14)]), '#ff6aa8', r=8, sm=False, ink=3, spec=1.0) for x, y, a in ((78, 200, 20), (392, 190, 50), (70, 380, -20), (398, 390, 70), (CX, 108, 10))]; return A
def swan(A, x, y, q=1):
    A.blob([[x + u * q, y + v * q] for u, v in ((-130, 44), (-150, -20), (-100, -6), (-40, -34), (40, -20), (92, 20), (86, 66), (30, 92), (-60, 90))], '#ffffff', r=44 * q, ink=4.4, spec=.4); A.tube([(x + u * q, y + v * q, r * q) for u, v, r in ((70, 40, 32), (112, -10, 24), (110, -76, 18), (72, -122, 17), (58, -160, 17), (90, -184, 17))], '#ffffff', sz=0, ink=4.4, spec=.4); A.blob(ringpts(x + 92 * q, y - 182 * q, 24 * q, 18)[:-1], '#ffffff', r=20 * q, ink=4, spec=.5); A.blob([[x + u * q, y + v * q] for u, v in ((108, -196), (156, -172), (152, -162), (108, -168))], '#ff9a3a', r=8 * q, ink=3.4, spec=.9); A.fill([[x + u * q, y + v * q] for u, v in ((104, -198), (118, -188), (114, -168), (102, -170))], '#1a1018'); A.fill(ringpts(x + 98 * q, y - 186 * q, 4 * q, 8), '#1a1018')
    for i in range(5): feather(A, x + (30 - i * 14) * q, y + (6 + i * 9) * q, 186 + i * 7 + (10 if i > 2 else 0), (150 - i * 12) * q, 44 * q, ['#ffffff', '#f6ecf6'][i % 2])
def ao_swan(): A = new('#ffc8e0'); A.glow(CX, 250, 130, '#ff9ac8', .5, True); moon(A, 170, 180, 74, 10, '#ffe0f0', .5); swan(A, 226, 370, 1.05); [A.line([[x0, y], [CX, y + 8], [x1, y]], '#ffd0e8', 5, a=.9, glow=5) for x0, x1, y in ((86, 380, 478), (130, 340, 496))]; [heart(A, x, y, q, a) for x, y, q, a in ((90, 280, .22, -14), (398, 300, .26, 12), (376, 118, .18, 8))]; return A

def du_storm(): A = new(); duoring(A, '#ffe04a', '#4fd8b0'); chain(A, [(116, 402), (180, 336), (CX, 290), (290, 236), (350, 178)], 1.3); bolt(A, [(150, 142), (206, 230), (190, 300), (270, 330), (320, 440)], 8, 5); return A
def du_skyspear():
    A = new(); duoring(A, '#ffe04a', '#ffb840'); A.tube([(136, 424, 9), (230, 300, 9), (290, 220, 9)], '#8a5a30', sz=9, rings=True, tk=.4, ink=4, spec=.6); A.blob(P(300, 206, -52, [(-14, -26), (30, -20), (112, 0), (30, 20), (-14, 26), (0, 0)]), '#fff0c0', r=18, sm=False, ink=4.4, spec=1.1); A.tube([(*p, 8) for p in P(292, 218, -52, [(0, -20), (0, 20)])], '#e8b840', sz=6, rings=True, ink=3, spec=1.0); A.glow(344, 150, 46, '#ffe9a0', .7, True); bolt(A, [(176, 128), (196, 220), (256, 262), (240, 350), (300, 430)], 7, 8); return A
def du_floe(): A = new(); duoring(A, '#56c0f0', '#b8ecff'); wave(A, 214, 336, 1.0, '#2a86c8'); [ice(A, x, y, a, l, w) for x, y, a, l, w in ((306, 300, -66, 128, 24), (346, 330, -40, 100, 19), (270, 290, -96, 96, 18), (330, 384, 8, 80, 17))]; return A
def du_ferry(): A = new(); duoring(A, '#ff5a68', '#8ad83a'); feather(A, 160, 420, -52, 290, 104, '#2a2030'); A.line([[160, 420], [330, 200]], '#b8a8c0', 3.4); feather(A, 180, 428, -84, 190, 70, '#3a1c2a'); [drop(A, x, y, r) for x, y, r in ((300, 330, 22), (344, 280, 15), (262, 396, 17), (330, 398, 12), (356, 344, 10))]; return A
def du_kiss():
    A = new(); duoring(A, '#ff5a68', '#ff9ac8'); [feather(A, CX, 330, a, 180, 58, c) for a, c in ((-150, '#241a2a'), (-122, '#30202e'), (-58, '#30202e'), (-30, '#241a2a'))]; heart(A, CX, 292, 1.06, 0, '#a81c40'); lips(A, CX, 286, .62, -8, '#1c0c18'); A.glow(CX, 288, 60, '#ff5a68', .25); drop(A, 262, 378, 13, '#d81c38', k=.5); return A
def sun(A, x, y, r):
    A.glow(x, y, r * 1.2, '#ffb840', .6, True)
    for i in range(12): a = i * 30; A.blob(P(x, y, a, [(r * .9, -r * .16), (r * (1.5 if i % 2 else 1.72), 0), (r * .9, r * .16)]), '#ffb840' if i % 2 else '#ffe29a', r=7, sm=False, ink=3, spec=.8)
    A.blob(ringpts(x, y, r, 30)[:-1], '#ffc84a', r=r * .7, ink=4, spec=1.0); spiral(A, x, y, r * .6, 4, '#8a4a10', '#fff6d0')
def du_sunmoon(): A = new(); duoring(A, '#ffb840', '#a8b4ff'); sun(A, 178, 258, 56); moon(A, 292, 330, 84, 200); star(A, 316, 190, 15); star(A, 160, 398, 11); return A
def flames(A, x, y, q=1, seed=1): [A.flame(x + u * q, y, a, l * q, w * q, seed=seed + i) for i, (u, a, l, w) in enumerate(((-70, -112, 150, 34), (70, -68, 150, 34), (-34, -98, 200, 40), (36, -82, 206, 40), (0, -90, 236, 46)))]
def du_aegis(): A = new(); duoring(A, '#ff9a34', '#d4deea'); flames(A, CX, 366, .98, 3); shield(A, CX, 306, .98, 0, '#dfe8f4'); return A
def du_boil(): A = new(); duoring(A, '#ff9a34', '#8ad83a'); flames(A, CX, 446, .8, 9); cauldron(A, CX, 292, .96); [bubble(A, x, y, r) for x, y, r in ((206, 206, 22), (256, 184, 17), (284, 216, 13), (226, 158, 11))]; A.flame(180, 450, -100, 74, 20, seed=4); A.flame(284, 450, -80, 74, 20, seed=5); return A
def du_whitewolf(): A = new('#bfe8ff'); duoring(A, '#b8ecff', '#c8a06a'); [ice(A, x, y, a, l, w) for x, y, a, l, w in ((170, 392, 150, 70, 16), (190, 410, 116, 76, 17), (236, 416, 84, 72, 16))]; wolfhead(A, 218, 288, 1.14, 1, '#dcecf8', '#ffffff', '#5ac8ff'); return A
def du_hunt(): 
    A = new(); duoring(A, '#9be86b', '#c8a06a'); t = np.linspace(R_(118), R_(422), 30); A.tube([(CX + np.cos(q) * 104, 280 + np.sin(q) * 116, 21) for q in t], '#a8b4c4', sz=0, ink=4.4, spec=1.0); [A.fill(ringpts(CX + np.cos(R_(a)) * 104, 280 + np.sin(R_(a)) * 116, 6, 8), '#2a2430') for a in (150, 185, 220, 320, 355, 30)]; horn(A, 214, 318, .8, -6); return A
def du_heartlock():
    A = new(); duoring(A, '#4fd8b0', '#ff9ac8'); chain(A, [(92, 214), (150, 262), (CX, 282), (314, 262), (372, 214)], 1.05); chain(A, [(92, 396), (150, 352), (CX, 332), (314, 352), (372, 396)], 1.05); A.tube([(CX + np.cos(q) * 48, 238 + np.sin(q) * 56, 13) for q in np.linspace(R_(172), R_(368), 20)], '#f2cc62', sz=0, ink=4, spec=1.0); heart(A, CX, 316, 1.0, 0, '#ff6aa8'); A.blob(ringpts(CX, 306, 19, 16)[:-1], '#f2cc62', r=14, ink=3, spec=1.0); A.fill([[CX - 6, 300], [CX + 6, 300], [CX + 9, 330], [CX - 9, 330]], '#2a0a18', sm=False); return A
def du_kingmoon(): A = new(); duoring(A, '#a8b4ff', '#d4deea'); moon(A, CX - 4, 318, 104, -90); crown(A, CX, 246, .82); star(A, CX, 352, 17); return A
if __name__ == '__main__':
    ns = sys.argv[1:] or [k for k in list(globals()) if k[:3] in ('cw_', 'cn_', 'og_', 'ar_', 'nu_', 'ao_', 'du_')]
    for n in ns: save(globals()[n](), n)

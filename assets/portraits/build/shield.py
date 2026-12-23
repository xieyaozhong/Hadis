from powers import *
import items
# 歐恆：康納爾王的四金邊盾。盾心是一張張口的面具——主人有難時它會尖叫。輸出神器立繪與四張強化立繪
def el(x, y, rx, ry, a=0, n=48): return [[x + np.cos(t) * rx * np.cos(R_(a)) - np.sin(t) * ry * np.sin(R_(a)), y + np.cos(t) * rx * np.sin(R_(a)) + np.sin(t) * ry * np.cos(R_(a))] for t in np.linspace(0, 6.2832, n, endpoint=False)]
def ochain(A, x, y, r, a=-14, q=.9, gem=None, scream=0, glowc=None):
    """a＝傾斜角、q＝壓扁比例、scream＝嘴張多大"""
    f = r / 170; G, G2, BR = '#e8b23c', '#ffe08a', '#7a4426'; E = lambda k, dx=0, dy=0: el(x + dx, y + dy, r * q * k, r * k, a)
    pt = lambda ang, k: (x + np.cos(R_(ang)) * r * q * k * np.cos(R_(a)) - np.sin(R_(ang)) * r * k * np.sin(R_(a)), y + np.cos(R_(ang)) * r * q * k * np.sin(R_(a)) + np.sin(R_(ang)) * r * k * np.cos(R_(a)))
    if glowc: A.add(cv2.GaussianBlur(A.mask(E(1.12), False), (0, 0), 16 * S).astype(np.float32) / 255 * .9, glowc)
    A.blob(E(1.0, 12 * f, 10 * f), '#3a2414', r=16 * f, sm=False, ink=4)                                       # 盾的厚度
    A.blob(E(1.0), G, r=15 * f, sm=False, ink=3.4, spec=.9)                                                     # 金框
    A.blob(E(.9), '#4a2a18', r=9 * f, sm=False, ink=3, spec=.4)
    for ph in (0, np.pi):                                                                                       # 框裡的繩結紋
        L = [pt(t, .845 + .038 * np.sin(np.deg2rad(t) * 20 + ph)) for t in np.linspace(0, 360, 361)]; A.line(L, '#2a1608', 7 * f, sm=False); A.line(L, G, 4.4 * f, sm=False); A.line([(u - .8, v - .8) for u, v in L], G2, 1.4 * f, sm=False)
    A.blob(E(.77), '#c9973a', r=6 * f, sm=False, ink=2.6, spec=.9); A.blob(E(.735), BR, r=60 * f, sm=False, ink=2.6, spec=.5, tex=planar(A, 20, 200 * f))
    rg = np.random.default_rng(4)
    for i in range(26): t0 = rg.uniform(0, 360); k = rg.uniform(.3, .68); A.line([pt(t0 + d, k) for d in (0, 5, 11)], '#4e2814' if i % 2 else '#a0643a', 1.3 * f, a=.8)
    for ang in (0, 90, 180, 270):                                                                               # 四道金邊
        o = [pt(ang + d, k) for d, k in ((-17, .8), (-20, .98), (-13, 1.09), (0, 1.13), (13, 1.09), (20, .98), (17, .8), (9, .62), (0, .5), (-9, .62))]; A.blob(o, G, r=12 * f, ink=3.4, spec=1.0)
        L = [pt(ang + d, k) for d, k in ((-11, .86), (-12, .98), (0, 1.05), (12, .98), (11, .86), (0, .6), (-11, .86))]; A.line(L, '#7a4a10', 2.6 * f); X, Y = pt(ang, .86); A.blob(el(X, Y, 10 * f, 10 * f), '#b8202c' if gem is None else gem, r=9 * f, sm=False, ink=2.4, spec=1.3)
    for k in range(4):                                                                                          # 四個曲旋紋繞著盾心
        c = 45 + k * 90; X, Y = pt(c, .55); t = np.linspace(0, 1, 30); L = [(X + np.cos(u * 11 + np.deg2rad(c)) * 27 * f * (1 - u * .86), Y + np.sin(u * 11 + np.deg2rad(c)) * 27 * f * (1 - u * .86)) for u in t]; A.line(L, '#2a1608', 8 * f); A.line(L, G, 5 * f); A.line([(u - 1, v - 1) for u, v in L], G2, 1.8 * f)
    A.blob(el(x + 3 * f, y + 4 * f, 58 * f * q, 60 * f, a), '#5a3210', r=10 * f, sm=False, ink=3); A.blob(el(x, y, 54 * f * q, 56 * f, a), '#d8a23a', r=46 * f, sm=False, ink=3, spec=1.0)   # 盾心的面具
    m = lambda pts: [(x + (u * q * np.cos(R_(a)) - v * np.sin(R_(a))) * f, y + (u * q * np.sin(R_(a)) + v * np.cos(R_(a))) * f) for u, v in pts]
    A.line(m([(-40, -22), (-24, -32), (-6, -20)]), '#6a3c0c', 5 * f); A.line(m([(40, -22), (24, -32), (6, -20)]), '#6a3c0c', 5 * f); A.blob(m([(-5, -20), (5, -20), (9, 6), (0, 12), (-9, 6)]), '#f0c458', r=7 * f, ink=1.8, spec=1.0)
    for s in (-1, 1): A.fill(m([(s * 34, -12), (s * 22, -20), (s * 10, -11), (s * 21, -4)]), '#2a0e06', ink=2); A.glow(*m([(s * 22, -12)])[0], 7 * f, glowc or '#ff9a3a', 1.0)
    h = 10 + scream * 12; A.fill(m([(-15 - scream * 3, 18), (0, 14), (15 + scream * 3, 18), (13 + scream * 3, 22 + h), (0, 28 + h), (-13 - scream * 3, 22 + h)]), '#220805', ink=2.4)
    if scream: A.glow(*m([(0, 22 + h * .5)])[0], 13 * f, glowc or '#ff8a2a', 1.2)
    return pt
def blade(A, x, y, a, L=250): sword(A, x, y, a, L, 24, gem='#ffcf6a')
def item():
    A = new(); blade(A, 112, 436, -50, 456); ochain(A, 244, 288, 166, a=-14); items.save(A, 'shield', (22, 66, 440))
def wide():
    A = new(); swoosh(A, 232, 290, 212, -70, 70, 40, ('#ff9a1e', '#ffd04a', '#fff6d0'), seed=2); swoosh(A, 232, 290, 212, 110, 250, 40, ('#ff9a1e', '#ffd04a', '#fff6d0'), seed=5); ochain(A, 232, 290, 158, a=0, q=.96, glowc='#ffb030')
    for d in (0, 90, 180, 270): rays(A, 232 + np.cos(R_(d)) * 170, 290 + np.sin(R_(d)) * 172, 8, 40, 8, ('#ff9a1e', '#ffd84a', '#fffbe0'), seed=d + 1, w=5)
    save(A, 'shield-wide')
def swift():
    A = new('#d8ffd0')
    for i, (dx, k) in enumerate(((-120, .3), (-62, .5))): B = new('#d8ffd0'); ochain(B, 270 + dx, 292 - dx * .1, 132, a=-16); g = B.rgb.mean(2, keepdims=True); A.rgb = A.rgb * (1 - B.a[..., None] * k) + (g * hexc('#5af08a') * 1.5) * B.a[..., None] * k; A.a = np.maximum(A.a, B.a * k)
    for y0, l in ((128, 210), (180, 250), (268, 260), (316, 220), (352, 160)): swoosh(A, 250, y0 + 160, 190, 212, 296, 12, ('#1ea04a', '#5af08a', '#e8ffe8'), ry=110, seed=y0)
    ochain(A, 288, 290, 146, a=-16, glowc='#4ae07a'); save(A, 'shield-swift')
def big():
    A = new('#bfe8ff')
    for k, (r, w) in enumerate(((222, 34), (186, 30), (150, 26))):
        for a0, a1 in ((-62, 62), (118, 242)): swoosh(A, 232, 290, r, a0, a1, w, ('#1c6ad0', '#5ac8ff', '#f0fcff'), seed=k * 7 + a0 + 90)
    ochain(A, 232, 290, 112, a=0, q=.96, scream=1, glowc='#5ac8ff')
    for i in range(14): a = i / 14 * 360 + 9; drop(A, 232 + np.cos(R_(a)) * 206, 290 + np.sin(R_(a)) * 204, 7, '#6ad0ff', a + 90)
    save(A, 'shield-big')
def leech():
    A = new('#ff9a8a'); 
    for a0, a1, r, sd in ((-40, 120, 206, 1), (150, 300, 200, 2), (60, 170, 176, 3)): swoosh(A, 232, 294, r, a0, a1, 24, ('#8a0a1e', '#e0203a', '#ff9aa8'), seed=sd)
    pt = ochain(A, 232, 284, 150, a=-10, gem='#ff2a48', glowc='#ff2a48')
    for i in range(16):
        g = i * 22.5 + 11; p = [pt(g - 6, .98), pt(g, 1.2), pt(g + 6, .98)]; A.blob(p, '#e8dcc8', r=5, sm=False, ink=2.6, spec=.8); q = [pt(g - 2.6, 1.09), pt(g, 1.2), pt(g + 2.6, 1.09)]; A.fill(q, '#c81430', sm=False)
    for x, y, r in ((232, 484, 16), (190, 470, 9), (280, 474, 10)): drop(A, x, y, r, '#d81a34')
    save(A, 'shield-leech')
if __name__ == '__main__':
    for f in (item, wide, swift, big, leech): f()

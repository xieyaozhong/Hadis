from powers import *
# 六位新神明的信物：544×544
def out(A, n, box=(0, 58, 464)):
    a = A.a.copy(); rgb = np.clip(A.rgb, 0, 1); g = rgb.mean(2, keepdims=True); rgb = np.clip(g + (rgb - g) * 1.1, 0, 1); im = np.dstack([rgb * a[..., None], a]); x0, y0, s = [int(v * S) for v in box]; im = cv2.resize(im[y0:y0 + s, x0:x0 + s], (544, 544), interpolation=cv2.INTER_AREA); al = np.maximum(im[..., 3:], 1e-4); im[..., :3] /= al
    cv2.imwrite(f'item_{n}.png', cv2.cvtColor((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8), cv2.COLOR_RGBA2BGRA))
def thimble():                                               # 沾過釜的拇指套：皮革縫的，指尖還沾著三滴
    A = new('#b6f05a'); A.blob(P(236, 300, 14, [(-84, 130), (-92, 20), (-74, -84), (0, -134), (74, -84), (92, 20), (84, 130), (0, 146)]), '#8a5a34', r=62, ink=4.6, spec=.45, cuts=[P(236, 300, 14, [(-66, -80), (-78, 20), (-70, 124)]), P(236, 300, 14, [(30, -120), (42, 0), (36, 132)])], cw=3)
    for k in range(9): c = P(236, 300, 14, [(38 + np.sin(k) * 2, -96 + k * 27)])[0]; A.line(P(*c, 14 + 58, [(-11, 0), (11, 0)]), '#2a160c', 7); A.line(P(*c, 14 + 58, [(-10, 0), (10, 0)]), '#e8d0a0', 3.4)
    A.tube([(*p, 14) for p in P(236, 300, 14, [(-88, 118), (-40, 134), (0, 138), (40, 134), (88, 118)])], '#e8b840', sz=9, rings=True, ink=4, spec=1.0); A.blob(P(236, 300, 14, [(-62, -84), (0, -140), (66, -84), (58, -30), (34, -52), (20, 4), (-4, -48), (-30, -10), (-48, -52)]), '#7ac83a', r=18, ink=3.4, spec=1.2); spiral(A, *P(236, 300, 14, [(-32, 52)])[0], 27, 4, '#3a2010', '#e8c08a')
    [drop(A, x, y, r) for x, y, r in ((114, 176, 17), (86, 246, 12), (128, 262, 10))]; [bubble(A, x, y, r) for x, y, r in ((300, 178, 13), (258, 150, 10))]; out(A, 'cerridwen', (18, 78, 428))
def tine():                                                  # 掉落的鹿角尖：斷面包著金箍，繫著皮繩和橡果
    A = new('#ffdf9a'); A.tube([(150, 440, 40), (190, 352, 37), (236, 262, 30), (300, 188, 20), (384, 128, 3)], '#c8a26a', sz=16, rings=True, tk=.7, ink=4.6, spec=.4); A.tube([(214, 306, 24), (170, 246, 17), (150, 176, 2)], '#c8a26a', sz=12, rings=True, tk=.6, ink=4, spec=.4)
    A.tube([(112, 414, 13), (152, 440, 14), (196, 446, 13)], '#e8b840', sz=8, rings=True, ink=4, spec=1.0); A.blob([[112, 432], [152, 456], [192, 462], [176, 484], [138, 480], [110, 460]], '#f0e2c0', r=12, ink=4); [A.line([[128 + i * 13, 452 + i * 5], [134 + i * 12, 470 + i * 3]], '#b89a6a', 2) for i in range(4)]
    A.tube([(196, 440, 5), (262, 430, 5), (300, 392, 5), (320, 420, 5)], '#6a4426', sz=6, ink=2.6); A.tube([(262, 430, 5), (284, 456, 5)], '#6a4426', sz=6, ink=2.6)
    for x, y in ((322, 440), (292, 476)): A.blob([[x - 17, y], [x, y - 7], [x + 17, y], [x + 11, y + 28], [x, y + 40], [x - 11, y + 28]], '#d8a45a', r=16, ink=3.4, spec=.8); A.blob([[x - 21, y + 2], [x - 14, y - 16], [x, y - 22], [x + 14, y - 16], [x + 21, y + 2], [x, y + 6]], '#7a5430', r=11, ink=3.2, tex=planar(A, 0, 8), tk=.8)
    oak(A, 268, 428, -28, 70, '#6aa84a'); spiral(A, 214, 342, 19, 3.4, '#24502a', '#a8e07a'); out(A, 'cernunnos', (30, 88, 420))
def links():                                                 # 一截金鍊：三節大環，最後一節刻著歐甘字
    A = new('#7affdc')
    for k, (x, y, a) in enumerate(((140, 180, 40), (232, 292, 60), (320, 404, 40))):
        L = [(*p, 21) for p in P(x, y, a, [(np.cos(t) * 88, np.sin(t) * 50) for t in np.linspace(.4, 6.7, 34)])]; A.tube(L, ['#e8b83a', '#f2cc62', '#e8b83a'][k], sz=0, ink=4.6, spec=1.1, coil=True)
        for t in np.linspace(.5, 5.8, 11): p = P(x, y, a, [(np.cos(t) * 88, np.sin(t) * 50)])[0]; q = np.rad2deg(np.arctan2(np.cos(t) * 50, -np.sin(t) * 88)) + a + 90; A.line(P(*p, q, [(-13, 0), (13, 0)]), '#6a4208', 5.4); A.line(P(*p, q, [(-12, 0), (12, 0)]), '#5af0c8' if k == 1 else '#fff0b8', 2.2, glow=5 if k == 1 else 0)
    for (x, y), a in (((184, 236), 50), ((278, 350), 50)): A.tube([(*p, 21) for p in P(x, y, a, [(-26, 24), (0, 30), (26, 24)])], '#f2cc62', sz=0, ink=0, spec=1.1, shadow=0)
    star(A, 108, 140, 15, '#ffffff', 1.0); star(A, 352, 436, 13, '#c8fff0', 1.0); out(A, 'ogma', (10, 70, 444))
def rim():                                                   # 銀輪的碎片：一段輪圈連著兩根輻條
    A = new('#c8d4ff'); A.glow(236, 290, 130, '#8a98ff', .45, True); cx, cy, r = 236, 520, 330
    for a in (-112, -72): A.tube([(cx + np.cos(R_(a)) * 150, cy + np.sin(R_(a)) * 150, 13), (cx + np.cos(R_(a)) * (r - 6), cy + np.sin(R_(a)) * (r - 6), 16)], '#a8b4dc', sz=0, ink=4.2, spec=1.0); e = [cx + np.cos(R_(a)) * 150, cy + np.sin(R_(a)) * 150]; A.blob(P(*e, a, [(-16, -10), (4, -18), (20, -12), (8, 0), (22, 12), (0, 18), (-14, 8)]), '#dfe6ff', r=8, sm=False, ink=3.4, spec=1.1)
    A.tube([(cx + np.cos(R_(t)) * r, cy + np.sin(R_(t)) * r, 34) for t in np.linspace(-128, -52, 26)], '#c8d2ec', sz=16, rings=True, tk=.8, ink=4.8, spec=1.0); A.tube([(cx + np.cos(R_(t)) * (r + 3), cy + np.sin(R_(t)) * (r + 3), 9) for t in np.linspace(-126, -54, 24)], '#eef2ff', sz=0, ink=2.6, spec=1.2)
    for a in (-116, -103, -90, -77, -64): x, y = cx + np.cos(R_(a)) * (r + 2), cy + np.sin(R_(a)) * (r + 2); A.blob(ringpts(x, y, 12, 14)[:-1], '#7a8aff', r=10, ink=3, spec=1.4); A.glow(x, y, 16, '#c8d4ff', .7)
    for a in (-129, -51): x, y = cx + np.cos(R_(a)) * r, cy + np.sin(R_(a)) * r; s = -1 if a < -90 else 1; A.blob([[x - s * 10, y - 38], [x + s * 14, y - 24], [x + s * 2, y - 6], [x + s * 18, y + 8], [x + s * 2, y + 22], [x + s * 6, y + 42], [x - s * 14, y + 32]], '#e4e8ff', r=9, sm=False, ink=3.6, spec=1.2)
    moon(A, 236, 380, 46, -90); [star(A, x, y, q) for x, y, q in ((92, 380, 15), (384, 360, 17), (150, 470, 10), (330, 462, 11))]; out(A, 'arianrhod', (12, 86, 440))
def rivet():                                                 # 銀臂的鉚釘：蕈形的大鉚釘，釘帽刻著三螺旋
    A = new('#eaf4ff', .9); A.tube([(268, 330, 34), (318, 420, 31), (346, 474, 26)], '#a8b4c4', sz=22, rings=True, tk=1.2, ink=4.6, spec=1.0); A.blob(P(350, 482, 62, [(-8, -30), (18, -24), (26, 0), (18, 24), (-8, 30)]), '#8a98ac', r=12, ink=4, spec=.9)
    A.blob(P(212, 230, 62, [(np.cos(t) * 78, np.sin(t) * 138) for t in np.linspace(0, 6.283, 33)[:-1]]), '#d4deea', r=70, ink=4.8, spec=1.0); L = P(212, 230, 62, [(-12 + np.cos(t) * 56, np.sin(t) * 112) for t in np.linspace(0, 6.4, 40)]); A.tube([(*p, 6) for p in L], '#e8b840', sz=7, rings=True, ink=2.8, spec=1.0, coil=True)
    for a in (-90, 30, 150): c = P(212, 230, 62, [(-12 + np.cos(R_(a)) * 20, np.sin(R_(a)) * 42)])[0]; spiral(A, *c, 27, 4.4, '#3a4456', '#ffffff', t0=R_(a))
    A.line(P(212, 230, 62, [(10, -96), (34, -70), (26, -40), (48, -20)]), '#3a4456', 3.6, sm=False); star(A, 128, 164, 24, '#ffffff', 1.2); star(A, 300, 160, 12); out(A, 'nuada', (14, 78, 436))
def plume():                                                 # 會跟著人飛的羽毛：粉白羽毛，羽根繫著心
    A = new('#ffc8e0'); A.glow(CX, 280, 120, '#ff9ac8', .4, True); Q = [(0, 0), (.08, -.16), (.2, -.3), (.25, -.2), (.3, -.36), (.45, -.42), (.5, -.3), (.56, -.42), (.72, -.38), (.76, -.27), (.82, -.31), (1.02, 0), (.9, .22), (.83, .18), (.78, .31), (.62, .4), (.57, .28), (.5, .41), (.36, .4), (.32, .28), (.26, .33), (.12, .2)]; A.blob(P(128, 452, -52, [(u * 420, v * 150) for u, v in Q]), '#fff0f8', r=26, sm=False, ink=4.4, spec=.5, cuts=[P(128, 452, -52, [(u * 420, 0), (u * 420 + 40, s * 34), (u * 420 + 66, s * 56)]) for u in np.linspace(.12, .78, 9) for s in (-1, 1)], cw=1.6); A.tube([(118, 466, 7), (220, 336, 6), (330, 196, 4), (378, 132, 1)], '#ffd0e4', sz=0, ink=2.6, spec=.9)
    A.tube([(126, 440, 5), (152, 470, 5), (188, 462, 5), (204, 480, 4)], '#e8b840', sz=5, rings=True, ink=2.4, spec=1.0); heart(A, 218, 492, .3, -8); swoosh(A, 250, 300, 196, 20, 110, 16, PK, seed=3); swoosh(A, 230, 300, 200, 190, 262, 16, PK, seed=5); [heart(A, x, y, q, a) for x, y, q, a in ((96, 250, .2, -14), (390, 330, .24, 12), (330, 430, .16, 0))]; out(A, 'aengus', (16, 90, 432))
if __name__ == '__main__':
    for f in (thimble, tine, links, rim, rivet, plume): f()

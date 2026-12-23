from heads import *
from meiche import bumps, strands, feather
ONE = np.ones((H, W), np.float32)
def face(A, hx, hy, ex, skin, eye, fem=False, old=False, brow='#2a1c18', lip=None, w=1.0, glow=None):
    """正面人臉：骨架做在高度圖上一次打光；ex＝表情"""
    L = lambda P: (np.array(P, float) * [w, 1] + [hx, hy]).tolist(); k = .7 if fem else 1
    F = [(0, 0, 5.5, 9, 3 * k), (0, 8, 5, 12, 5.5 * k), (0, 22, 6 * (.85 if fem else 1), 8, 8 * k), (0, 29, 7.5 * (.85 if fem else 1), 5.5, 8.5 * k), (-10, 31, 4.2, 4.2, 4.5 * k), (10, 31, 4.2, 4.2, 4.5 * k), (0, 38, 12, 3, -3), (-27, -19, 17, 5.5, 7 * k), (27, -19, 17, 5.5, 7 * k), (-27, -3, 13, 7, -6), (27, -3, 13, 7, -6), (-42, 16, 13, 8, 6), (42, 16, 13, 8, 6), (-36, 42, 11, 15, -7 * k), (36, 42, 11, 15, -7 * k), (0, 50, 14, 3.4, 4), (0, 62, 12, 4, 5.5), (0, 69, 13, 3, -3), (0, 82, 13, 8, 7), (0, -56, 34, 16, 4)]
    if old: F += [(-20, 36, 2.4, 11, -6), (20, 36, 2.4, 11, -6), (0, -44, 30, 1.8, -5), (0, -54, 26, 1.8, -4), (-30, 8, 13, 2.4, -5), (30, 8, 13, 2.4, -5), (0, -24, 2, 5, -5)]
    pts = [[-60, -50], [-38, -88], [0, -98], [38, -88], [60, -50], [60, 2], [50, 40], [30, 74], [11, 92], [-11, 92], [-30, 74], [-50, 40], [-60, 2]] if fem else [[-62, -50], [-38, -88], [0, -98], [38, -88], [62, -50], [62, 4], [54, 44], [37, 78], [16, 96], [-16, 96], [-37, 78], [-54, 44], [-62, 4]]
    A.blob(L(pts), skin, r=52, tex=(bumps(hx + A.ox, hy + A.oy, [(x * w, y, sx, sy, a) for x, y, sx, sy, a in F]), ONE), spec=.24, tk=1.1)
    sk = cv2.GaussianBlur(sum(A.mask(L([[s * 10, -8], [s * 28, -20], [s * 50, -9], [s * 44, 8], [s * 26, 12], [s * 11, 6]])).astype(np.float32) for s in (-1, 1)) / 255, (0, 0), 4 * S) * (.34 if fem else .42); A.rgb = A.rgb * (1 - sk[..., None]) + hexc(skin) * .42 * sk[..., None]
    A.line(L([[-13, 32], [-7, 35], [0, 37], [7, 35], [13, 32]]), '#3a2420', 1.8, a=.75)
    lid = dict(n=3.5, s=5, a=3, o=.5)[ex] + (1.5 if old else 0) - (1.2 if fem else 0); tl = dict(n=1, s=.5, a=5, o=2)[ex]
    for s in (-1, 1):
        A.fill(L([[s * 13, 1 + tl * .6], [s * 26, -12 + lid], [s * 43, -5 - tl * .5], [s * 28, 6]]), '#140a0c', ink=1.1); A.fill(L([[s * 16, .5 + tl * .6], [s * 27, -9 + lid], [s * 39, -4 - tl * .4], [s * 28, 4.8]]), '#efe8dc'); cx, cy = hx + 27.5 * s * w, hy - 2 + lid * .3
        A.fill([[cx + np.cos(a) * 5.8, cy + np.sin(a) * 5.8] for a in np.linspace(0, 6.28, 14)[:-1]], eye); A.fill([[cx + np.cos(a) * 2.4, cy + np.sin(a) * 2.4] for a in np.linspace(0, 6.28, 10)[:-1]], '#0c0608'); A.fill([[cx - 4, cy - 3], [cx - 1.6, cy - 4.2], [cx - 1.6, cy - 1.6]], '#ffffff')
        A.line(L([[s * 12, 2 + tl * .6], [s * 26, -13 + lid], [s * 45, -6 - tl * .6]] + ([[s * 50, -10]] if fem else [])), '#120808', 3.4 if fem else 3)
        if glow and ex in 'ao': A.glow(cx, cy, 6, glow, .8); A.glow(cx, cy, 17, glow, .28)
        b = dict(n=1, s=-2, a=8, o=-3 if fem else 2)[ex]; th = 3.2 if fem else 6; A.blob(L([[s * 7, -19 + b], [s * 28, -30 + b * .2], [s * 53, -24 - b * .3], [s * 30, -30 + th + b * .3], [s * 8, -19 + th + 2 + b]]), brow, r=4, ink=.5, shadow=0)
    my = hy + 56; lp = lip or '#8a4a40'
    if ex == 'o': A.fill([[hx - 17 * w, my - 5], [hx, my - 9], [hx + 17 * w, my - 5], [hx + 13 * w, my + 13], [hx, my + 19], [hx - 13 * w, my + 13]], '#2e0a10', ink=2); A.fill([[hx - 13, my - 5], [hx, my - 8], [hx + 13, my - 5], [hx, my]], '#f0e8dc'); A.fill([[hx - 8, my + 12], [hx, my + 7], [hx + 8, my + 12], [hx, my + 16]], '#b04a54')
    elif ex == 'a': A.line([[hx - 19 * w, my + 5], [hx - 7, my], [hx + 7, my], [hx + 19 * w, my + 5]], '#30120f', 3); A.line([[hx - 12, my + 9], [hx, my + 8], [hx + 12, my + 9]], lp, 2.6, a=.6)
    else:
        up = 7 if ex == 's' else 0
        if fem or lip: A.blob([[hx - 17 * w, my - up * .5], [hx - 6, my - 5], [hx, my - 3.4], [hx + 6, my - 5], [hx + 17 * w, my - up * .5], [hx + 8, my + 6], [hx, my + 7.4], [hx - 8, my + 6]], lp, r=6, ink=0, shadow=.25, spec=.35)
        A.line([[hx - 19 * w, my + 1.5 - up * .7], [hx - 7, my + 1.2], [hx, my + 2.2], [hx + 7, my + 1.2], [hx + 19 * w, my + 1.5 - up * .7]], '#30120f', 2.4)
def neck(A, hx, hy, skin, w=36, sh=150, y=366):
    nk = np.clip(1 - .55 * np.exp(-((XX / S - hx) ** 2 / 1900 + (YY / S - hy - 104) ** 2 / 700)), 0, 1).astype(np.float32); t = bumps(hx, 430, [(-13, -110, 6, 38, 7), (13, -110, 6, 38, 7), (0, -120, 8, 40, -4), (-44, -52, 32, 5, 7), (44, -52, 32, 5, 7), (0, -60, 8, 8, -7)])
    A.blob([[hx - w, hy + 66], [hx + w, hy + 66], [hx + w + 4, y - 34], [hx + sh * .7, y], [hx + sh, y + 40], [hx + sh, 600], [hx - sh, 600], [hx - sh, y + 40], [hx - sh * .7, y], [hx - w - 4, y - 34]], skin, r=42, tex=(t, nk), spec=.2)
def spiral(A, x, y, r, w=2, dark='#3a2208', lite='#ffe6a0', t0=0, n=1.9, d=1): t = np.linspace(0, 1, 34); P = [(x + np.cos(d * a * n * 6.28 + t0) * r * (1 - a * .88), y + np.sin(d * a * n * 6.28 + t0) * r * (1 - a * .88)) for a in t]; A.line(P, dark, w * 1.9); A.line([(a - .7, b - .7) for a, b in P], lite, w * .8)
def braid(A, P, w, col, ink=2.4):
    q = smooth(P, 6, False); d = 0
    for i in range(1, len(q)):
        d += np.hypot(*(q[i] - q[i - 1]))
        if d > w * .82: d = 0; a = np.arctan2(*(q[i] - q[i - 1])[::-1]); c, n = np.cos(a), np.sin(a); x, y = q[i]; k = 1 - .5 * i / len(q); [A.blob([[x + (u * c - v * n) * w * k, y + (u * n + v * c) * w * k] for u, v in ((-.75, s * .1), (-.1, s * .95), (.85, s * .62), (.55, s * -.12))], col, r=6, ink=ink * .7, spec=.5, shadow=.3) for s in (-1, 1)]
def glaistig(ex):
    A = Art(); A.rim = hexc('#fff0a8'); A.rimk = .7; rg = np.random.default_rng(4); HR = ['#d8a83c', '#eac45a', '#c08e2c']; hx, hy = 232, 184; SK = '#e6c4a8'; A.oy = 28
    for s in (-1, 1): strands(A, (hx + s * 42, 112), (hx + s * 118, 540), 10, 10, HR, rg, (30, 90), s * 40); strands(A, (hx + s * 26, 104), (hx + s * 70, 480), 7, 10, HR, rg, (34, 60), s * 24)
    A.oy = 0; neck(A, hx, hy + 28, SK, 29, 132, 372)
    A.blob([[104, 436], [148, 404], [184, 414], [232, 456], [280, 414], [316, 404], [360, 436], [372, 600], [92, 600]], '#3f8a3a', r=36, cuts=[[[150, 420], [160, 500], [140, 590]], [[314, 420], [304, 500], [324, 590]], [[232, 470], [226, 540], [234, 590]], [[190, 440], [200, 520], [184, 590]], [[274, 440], [264, 520], [280, 590]]], cw=2.6, spec=.3)
    A.tube([(100, 440, 7), (146, 408, 7), (184, 416, 7), (232, 460, 7), (280, 416, 7), (318, 408, 7), (364, 440, 7)], '#d8a83c', sz=6, rings=True, ink=2.4)
    for x, y, r in ((232, 470, 15),): A.blob([[x - r, y], [x, y - r], [x + r, y], [x, y + r]], '#e8c060', r=9, ink=2.4, spec=.8); spiral(A, x, y, 9, 1.6)
    # 耳朵與小羊角
    A.oy = 28
    for s in (-1, 1): A.blob([[hx + s * 54, hy - 12], [hx + s * 96, hy - 32], [hx + s * 104, hy - 16], [hx + s * 80, hy + 6], [hx + s * 56, hy + 12]], '#d8b090', r=12, ink=2.6)
    face(A, hx, hy, ex, SK, '#4f9a3a', fem=True, brow='#a87a28', lip='#c8605a', glow='#b8ff6a')
    for s in (-1, 1): A.horn([(hx + s * 30, 104, 12), (hx + s * 44, 66, 10), (hx + s * 68, 42, 6), (hx + s * 94, 44, 1)], '#b8a078', sz=7)
    for s in (-1, 1): strands(A, (hx + s * 12, 92), (hx + s * 74, 300), 8, 8, HR, rg, (40, 34), s * 34)
    strands(A, (hx - 8, 88), (hx - 46, 146), 5, 7, HR, rg, (18, 24), -10); strands(A, (hx + 10, 88), (hx + 46, 142), 4, 7, HR, rg, (16, 24), 10)
    braid(A, [(150, 300), (128, 380), (138, 460), (120, 540), (128, 590)], 17, '#e0b448')
    for x, y, a in ((176, 96, -150), (204, 84, -110), (232, 80, -90), (262, 84, -70), (290, 98, -30)): 
        aa = np.deg2rad(a); A.blob([[x, y], [x + np.cos(aa - .5) * 13, y + np.sin(aa - .5) * 13], [x + np.cos(aa) * 26, y + np.sin(aa) * 26], [x + np.cos(aa + .5) * 13, y + np.sin(aa + .5) * 13]], '#6aa84a', r=6, ink=2)
    for x, y in ((190, 92), (232, 84), (276, 92)): [A.blob([[x + np.cos(t) * 7 - 4.6, y + np.sin(t) * 7], [x + np.cos(t) * 7, y + np.sin(t) * 7 - 4.6], [x + np.cos(t) * 7 + 4.6, y + np.sin(t) * 7], [x + np.cos(t) * 7, y + np.sin(t) * 7 + 4.6]], '#fff4e0', r=4, ink=1.1) for t in np.linspace(0, 6.28, 6)[:-1]]; A.blob([[x - 3.4, y], [x, y - 3.4], [x + 3.4, y], [x, y + 3.4]], '#f0c040', r=3, ink=1)
    # 手上的一碗牛奶
    A.oy = 0
    A.blob([[300, 486], [404, 486], [394, 534], [368, 556], [336, 556], [310, 534]], '#8a5a34', r=20, ink=3, cuts=[[[306, 504], [352, 512], [398, 504]]]); A.blob([[300, 486], [328, 476], [376, 476], [404, 486], [376, 497], [328, 497]], '#fbf6ea', r=7, ink=2.6, spec=.5)
    if ex == 'a': A.glow(352, 486, 30, '#b8ff6a', .35)
    A.tube([(452, 600, 22), (436, 560, 19), (414, 536, 15)], SK, sz=0, ink=2.8)
    for k, y in enumerate((506, 519, 532, 545)): A.tube([(420 - k * 3, y + 8, 8.4), (398 - k * 5, y + 1, 8), (372 - k * 3 + (k in (0, 3)) * 8, y + 2, 6.6)], SK, sz=0, ink=2.2)
    return A.out()
def scathach(ex):
    A = Art(); A.rim = hexc('#ff9a7a'); A.rimk = .8; rg = np.random.default_rng(8); HR = ['#1e1a22', '#2a2430', '#18141c']; hx, hy = 224, 186; SK = '#d8a888'
    # 長矛在背後
    A.tube([(392, 620, 7), (372, 300, 7), (358, 70, 7)], '#7a5030', sz=0, ink=3, spec=.5); A.blob([[356, 78], [340, 44], [352, 2], [366, 42]], '#d8dce8', r=9, sm=False, ink=3, spec=.9)
    for i in range(3): A.blob([[354, 74 + i * 15], [332, 92 + i * 15], [352, 90 + i * 15]], '#b8bcc8', r=5, sm=False, ink=2.2, spec=.7); A.blob([[362, 74 + i * 15], [384, 92 + i * 15], [364, 90 + i * 15]], '#9a9eaa', r=5, sm=False, ink=2.2, spec=.7)
    A.oy = 30
    strands(A, (hx + 34, 78), (hx + 168, 330), 12, 11, HR, rg, (30, 90), 60); strands(A, (hx + 20, 86), (hx + 130, 400), 8, 11, HR, rg, (30, 60), 60)
    A.oy = 0; neck(A, hx, hy + 30, SK, 31, 150, 374)
    A.blob([[20, 470], [60, 410], [130, 378], [168, 390], [150, 470], [120, 600], [0, 600]], '#a82430', r=34, cuts=[[[90, 400], [74, 480], [40, 590]], [[126, 390], [112, 480], [90, 590]]], cw=3)
    A.blob([[136, 420], [180, 404], [224, 430], [268, 404], [318, 420], [336, 600], [118, 600]], '#4a3440', r=34, spec=.4, cuts=[[[224, 434], [224, 590]]], cw=3)
    for y in (470, 506, 542): A.tube([(128, y, 8), (224, y + 12, 8), (324, y, 8)], '#8a5a34', sz=0, ink=2.4, spec=.5); [A.blob([[x - 5, y + 8 - abs(x - 224) * .06], [x, y + 3 - abs(x - 224) * .06], [x + 5, y + 8 - abs(x - 224) * .06], [x, y + 13 - abs(x - 224) * .06]], '#e0b84a', r=4, ink=1.5, spec=.9) for x in (150, 186, 224, 262, 298)]
    A.blob([[290, 404], [340, 372], [396, 396], [414, 450], [380, 476], [316, 456]], '#6a7080', r=26, spec=.7, cuts=[[[312, 420], [356, 404], [402, 430]], [[318, 440], [360, 428], [398, 456]]], cw=2.6); spiral(A, 360, 418, 15, 2.2, '#2a2c34', '#e8ecf4')
    A.blob([[150, 412], [168, 394], [186, 412], [168, 430]], '#e8c060', r=11, ink=2.6, spec=.9); spiral(A, 168, 412, 10, 1.8)
    A.oy = 30
    face(A, hx, hy, ex, SK, '#8a3a34', fem=True, brow='#1e161a', lip='#a84a44', glow='#ff8a5a')
    A.line([[hx - 50, hy + 4], [hx - 36, hy + 20], [hx - 30, hy + 44]], '#8a4438', 3); A.line([[hx - 50, hy + 3], [hx - 36, hy + 19], [hx - 30, hy + 43]], '#f0c4a8', 1.1)
    for s in (-1, 1): strands(A, (hx + s * 8, 92), (hx + s * (68 if s > 0 else 66), 232), 6, 7.5, HR, rg, (40, 22), s * 30)
    A.tube([(hx - 66, 128, 8), (hx - 40, 104, 8.5), (hx, 95, 9), (hx + 40, 104, 8.5), (hx + 66, 128, 8)], '#d8a83c', sz=7, rings=True, ink=2.6, spec=.8); A.blob([[hx - 9, 98], [hx, 86], [hx + 9, 98], [hx, 112]], '#c82a3a', r=7, ink=2, spec=1.0)
    for x, y, a, l in ((hx + 58, 100, -62, 92), (hx + 64, 112, -40, 88), (hx + 50, 90, -82, 78)): feather(A, x, y, a, l, 24, '#c83040')
    return A.out()
def greenknight(ex):
    A = Art(); A.rim = hexc('#d8ff9a'); A.rimk = .75; rg = np.random.default_rng(12); HR = ['#1e5a26', '#2e7a34', '#184a20', '#3a9040']; hx, hy = 232, 190; SK = '#7ab86a'
    A.tube([(60, 620, 9), (74, 330, 9), (84, 60, 9)], '#5a4426', sz=0, ink=3, spec=.4); A.blob([[80, 60], [22, 30], [8, 90], [22, 158], [82, 132]], '#b8d8b8', r=20, ink=3.4, spec=.9, cuts=[[[36, 50], [28, 92], [38, 140]]]); A.line([[12, 46], [2, 92], [14, 146]], '#f4fff0', 3); A.blob([[90, 70], [118, 84], [90, 110]], '#9ac09a', r=8, sm=False, ink=3, spec=.8); spiral(A, 54, 94, 16, 2.2, '#2a4a2a', '#eaffd8')
    for s in (-1, 1): strands(A, (hx + s * 48, 116), (hx + s * 116, 360), 10, 12, HR, rg, (28, 60), s * 30)
    neck(A, hx, hy, SK, 40, 176, 376)
    A.blob([[36, 470], [92, 404], [160, 388], [232, 424], [304, 388], [372, 404], [428, 470], [440, 600], [24, 600]], '#2a6a32', r=40, spec=.5, tex=planar(A, 90, 15), tk=.9)
    for s in (-1, 1): A.blob([[232 + s * 96, 400], [232 + s * 150, 376], [232 + s * 204, 408], [232 + s * 216, 470], [232 + s * 170, 490], [232 + s * 110, 460]], '#3f8a44', r=30, spec=.7, cuts=[[[232 + s * 112, 440], [232 + s * 160, 424], [232 + s * 212, 452]], [[232 + s * 108, 420], [232 + s * 156, 400], [232 + s * 206, 428]]], cw=2.8); spiral(A, 232 + s * 160, 428, 17, 2.2, '#123a18', '#e8d070', d=s)
    face(A, hx, hy, ex, SK, '#c83a2a', brow='#1a4a20', w=1.06, glow='#ff6a3a')
    # 冬青冠與鬍子
    strands(A, (hx - 20, 272), (hx - 40, 470), 9, 13, HR, rg, (60, 90), -20); strands(A, (hx + 20, 272), (hx + 40, 470), 9, 13, HR, rg, (60, 90), 20); strands(A, (hx, 276), (hx, 500), 7, 13, HR, rg, (40, 50), 4)
    for s in (-1, 1): A.tube([(hx + s * 3, hy + 42, 8), (hx + s * 24, hy + 48, 10), (hx + s * 46, hy + 66, 7), (hx + s * 60, hy + 92, 1)], '#2e7a34', sz=0, ink=2.2, spec=.5)
    if ex in 'oa': A.fill([[hx - 16, hy + 54], [hx, hy + 50], [hx + 16, hy + 54], [hx + 12, hy + (72 if ex == 'o' else 62)], [hx, hy + (78 if ex == 'o' else 65)], [hx - 12, hy + (72 if ex == 'o' else 62)]], '#2a0a10', ink=2); A.fill([[hx - 13, hy + 54], [hx, hy + 51], [hx + 13, hy + 54], [hx, hy + 59]], '#f4f0dc')
    elif ex == 's': A.line([[hx - 18, hy + 54], [hx, hy + 61], [hx + 18, hy + 54]], '#1a0a0c', 3)
    for s in (-1, 1): strands(A, (hx + s * 10, 96), (hx + s * 72, 210), 6, 9, HR, rg, (44, 20), s * 26)
    def holly(x, y, a, l):
        a = np.deg2rad(a); c, n = np.cos(a), np.sin(a); Q = [(0, 0), (.18, -.2), (.3, -.1), (.46, -.32), (.6, -.14), (.78, -.24), (1, 0), (.78, .24), (.6, .14), (.46, .32), (.3, .1), (.18, .2)]; A.blob([[x + (u * c - v * n) * l, y + (u * n + v * c) * l] for u, v in Q], '#2f8a3a', r=7, sm=False, ink=2.2, spec=.6, cuts=[[[x, y], [x + c * l * .5, y + n * l * .5], [x + c * l * .95, y + n * l * .95]]], cw=1.4)
    for i, a in enumerate(np.linspace(-172, -8, 9)): r = np.deg2rad(a); x, y = hx + np.cos(r) * 66, 122 + np.sin(r) * 34; holly(x, y, a + (-24 if i % 2 else 24), 46)
    for x, y in ((hx - 34, 94), (hx - 22, 88), (hx + 30, 92), (hx + 42, 98), (hx + 2, 84)): A.blob([[x - 7, y], [x, y - 7], [x + 7, y], [x, y + 7]], '#d8262e', r=6, ink=2, spec=1.0)
    return A.out()
def myrddin(ex):
    A = Art(); A.rim = hexc('#9ae0ff'); A.rimk = .8; rg = np.random.default_rng(21); HR = ['#d8d4c8', '#eeeadc', '#b8b4a8', '#a8b890']; hx, hy = 232, 192; SK = '#d8b094'
    for s in (-1, 1): strands(A, (hx + s * 46, 118), (hx + s * 128, 420), 10, 11, HR, rg, (30, 90), s * 40)
    neck(A, hx, hy, SK, 32, 140, 380)
    for row, (y, n) in enumerate(((540, 9), (484, 8), (430, 7))):   # 狼皮
        for s in (-1, 1):
            for i in range(n): x = 232 + s * (210 - i * 22 - row * 14); A.tube([(x, y - 30, 14), (x + s * 5, y + 10, 11), (x + s * 9, y + 50, 1)], ['#5a524c', '#6a625a', '#7a7268', '#4e4742'][(i + row) % 4], sz=0, ink=2.2, spec=.3)
    face(A, hx, hy, ex, SK, '#4ab0e0', old=True, brow='#e8e4d8', glow='#7ad8ff')
    strands(A, (hx - 22, 262), (hx - 60, 540), 10, 12, HR, rg, (60, 110), -26); strands(A, (hx + 22, 262), (hx + 60, 540), 10, 12, HR, rg, (60, 110), 26); strands(A, (hx, 270), (hx, 560), 8, 12, HR, rg, (44, 70), 6)
    for s in (-1, 1): A.tube([(hx + s * 3, hy + 42, 7), (hx + s * 24, hy + 48, 9), (hx + s * 48, hy + 70, 7), (hx + s * 66, hy + 104, 1)], '#eeeadc', sz=0, ink=2.1, spec=.4)
    if ex in 'oa': A.fill([[hx - 15, hy + 54], [hx, hy + 50], [hx + 15, hy + 54], [hx + 12, hy + (72 if ex == 'o' else 62)], [hx, hy + (78 if ex == 'o' else 65)], [hx - 12, hy + (72 if ex == 'o' else 62)]], '#2a0a10', ink=2); A.fill([[hx - 12, hy + 54], [hx, hy + 51], [hx + 12, hy + 54], [hx, hy + 58]], '#e8dcb8')
    elif ex == 's': A.line([[hx - 17, hy + 54], [hx, hy + 61], [hx + 17, hy + 54]], '#1a0a0c', 3)
    for s in (-1, 1): strands(A, (hx + s * 14, 98), (hx + s * 76, 262), 7, 9, HR, rg, (44, 30), s * 32)
    # 纏在頭上的枝條與蘋果
    for s in (-1, 1):
        A.tube([(hx + s * 26, 106, 10), (hx + s * 58, 74, 9), (hx + s * 96, 58, 7), (hx + s * 136, 26, 1.5)], '#6a4c30', sz=0, ink=2.8); A.tube([(hx + s * 70, 68, 7), (hx + s * 76, 40, 5), (hx + s * 66, 12, 1)], '#6a4c30', sz=0, ink=2.6); A.tube([(hx + s * 100, 56, 6), (hx + s * 130, 64, 4), (hx + s * 156, 58, 1)], '#6a4c30', sz=0, ink=2.4)
        for x, y, a in ((60, 62, -130), (84, 44, -60), (112, 40, -120), (142, 22, -40), (68, 10, -90), (156, 56, 0), (120, 72, 70), (40, 88, -150)): r = np.deg2rad(a if s > 0 else 180 - a); X = hx + s * x; A.blob([[X, y], [X + np.cos(r - .45) * 13, y + np.sin(r - .45) * 13], [X + np.cos(r) * 27, y + np.sin(r) * 27], [X + np.cos(r + .45) * 13, y + np.sin(r + .45) * 13]], '#7ab84a' if (x // 4) % 2 else '#5a9a3a', r=6, ink=2, cuts=[[[X, y], [X + np.cos(r) * 24, y + np.sin(r) * 24]]], cw=1.2)
    A.tube([(hx - 64, 124, 8), (hx - 38, 104, 8), (hx, 97, 8), (hx + 38, 104, 8), (hx + 64, 124, 8)], '#6a4c30', sz=5, rings=True, ink=2.6)
    for x, y in ((hx - 92, 84), (hx + 104, 82)): A.tube([(x, y - 20, 2.4), (x + 1, y - 10, 2.4)], '#4a3420', sz=0, ink=1.8); A.blob([[x - 13, y - 2], [x - 6, y - 12], [x, y - 9], [x + 6, y - 12], [x + 13, y - 2], [x + 8, y + 12], [x, y + 14], [x - 8, y + 12]], '#d83a34', r=11, ink=2.4, spec=1.0)
    if ex in 'ao': A.glow(120, 470, 40, '#ff6a4a', .5); A.glow(344, 470, 40, '#a8e0ff', .5)
    return A.out()
if __name__ == '__main__':
    import sys
    for n in sys.argv[1:] or ['glaistig', 'scathach', 'greenknight', 'myrddin']: sheet(globals()[n], n)

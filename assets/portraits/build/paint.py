# 離線立繪工具：每個部件先算出高度圖（管狀身體用解析式，其他用距離膨脹），再打光、加鱗片、描墨線與金色逆光
import numpy as np, cv2
LO = .34; S = 2; W, H = 464 * S, 580 * S
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
rng = np.random.default_rng(7)
def _noise():
    n = np.zeros((H, W), np.float32)
    for k, a in ((3, .5), (9, .3), (31, .35)):
        n += a * cv2.resize(rng.standard_normal((H // k + 2, W // k + 2)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
    return n
NOISE = _noise()
GRAIN = cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), 0.9); GRAIN /= GRAIN.std()
hexc = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
def smooth(pts, n=14, close=True):
    p = np.array(pts, np.float32); m = len(p); out = []
    for i in range(m if close else m - 1):
        g = lambda k: p[k % m] if close else p[min(max(k, 0), m - 1)]
        a, b, c, d = g(i - 1), g(i), g(i + 1), g(i + 2)
        t = np.linspace(0, 1, n, endpoint=False)[:, None]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    if not close: out.append(p[-1:])
    return np.concatenate(out)
class Art:
    def __init__(s): s.rgb = np.zeros((H, W, 3), np.float32); s.a = np.zeros((H, W), np.float32); s.rim = hexc('#ffb347'); s.rimk = .9; s.ox = s.oy = 0; s.ang = 0; s.piv = (0, 0); s.fx = 1; s.sc = 1; s.pre = None
    def T(s, pts):                                            # 目前的座標變換：先縮放鏡射、再繞支點轉、最後平移
        p = np.array(pts, np.float32).reshape(-1, 2)
        if s.pre: a, cx, cy = s.pre; a = np.deg2rad(a); d = p - [cx, cy]; p = np.stack([d[:, 0] * np.cos(a) - d[:, 1] * np.sin(a) + cx, d[:, 0] * np.sin(a) + d[:, 1] * np.cos(a) + cy], 1)
        q = (p - s.piv) * [s.fx * s.sc, s.sc]; a = np.deg2rad(s.ang) * s.fx; c, n = np.cos(a), np.sin(a)
        return np.stack([q[:, 0] * c - q[:, 1] * n, q[:, 0] * n + q[:, 1] * c], 1) + np.array(s.piv) + [s.ox, s.oy]
    def mask(s, pts, sm=True, raw=False):
        p = np.array(pts, np.float32) if raw else s.T(pts); p = smooth(p) if sm else p; m = np.zeros((H, W), np.uint8)
        cv2.fillPoly(m, [np.round(p * S * 16).astype(np.int32)], 255, cv2.LINE_AA, 4); return m
    def light(s, h, col, m, spec=.35, amb=.30, shin=22, nz=1.0, rim=None, ao=None, gl=None):
        h = h.astype(np.float32); gx = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3) / 8; gy = cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3) / 8
        l = np.sqrt(gx * gx + gy * gy + nz * nz); nx, ny, n = -gx / l, -gy / l, nz / l
        d = np.clip(nx * -.52 + ny * -.60 + n * .61, 0, 1); hv = np.clip(nx * -.29 + ny * -.33 + n * .90, 0, 1) ** shin
        sh = amb + (1 - amb) * d; sh = sh * (1 + .05 * GRAIN) + .03 * NOISE
        sh = .55 * sh + .45 * (np.floor(np.clip(sh, 0, 1) * 5 + .5) / 5)          # 稍微分階，像木刻上色
        lo = np.clip((YY / S - 300) / 300, 0, 1) * LO; sh = sh * (1 - lo)          # 越往下越暗，視線留在臉上
        c = col * (sh[..., None] ** np.array([.95, 1.12, 1.02], np.float32)) * 1.22
        c += spec * hv[..., None] * np.array([1, .95, .85], np.float32)
        r = np.clip(nx * .80 + ny * -.05 - .42, 0, 1) * 1.9; c += (s.rimk if rim is None else rim) * r[..., None] * s.rim
        if ao is not None: c *= ao[..., None]
        if gl is not None: c += gl
        return np.clip(c, 0, 1)
    def put(s, c, m, ink=3.2, shadow=.55, soft=9):
        mf = m.astype(np.float32) / 255
        if shadow: sm = cv2.GaussianBlur(np.roll(np.roll(mf, int(4 * S), 0), int(3 * S), 1), (0, 0), soft * S / 2); s.rgb *= (1 - shadow * sm * (1 - mf * 0))[..., None]
        if ink:
            k = max(1, int(ink * S)); o = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k * 2 // 2 * 2 + 1, k * 2 // 2 * 2 + 1))); o = cv2.GaussianBlur(o, (3, 3), 0).astype(np.float32) / 255
            s.rgb = s.rgb * (1 - o[..., None]) + np.array([.055, .03, .05], np.float32) * o[..., None]; s.a = np.maximum(s.a, o)
        s.rgb = s.rgb * (1 - mf[..., None]) + c * mf[..., None]; s.a = np.maximum(s.a, mf)
    def blob(s, pts, col, r=26, sm=True, tex=None, tk=1.0, ink=3.2, spec=.35, shadow=.55, cuts=(), cw=2.2, rim=None, amb=.30, flat=1.0, col2=None, glow=None, raw=False):
        """膨脹的部件：r=邊緣圓角範圍；tex=紋理高度圖；cuts=刻線"""
        m = s.mask(pts, sm, raw); b = (m > 127).astype(np.uint8); d = cv2.distanceTransform(b, cv2.DIST_L2, 5) / S; t = np.clip(d / r, 0, 1); h = np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)) * r * S * flat; h = cv2.GaussianBlur(h, (0, 0), 1.6 * S)
        ao = np.ones((H, W), np.float32)
        if tex is not None: th, ta = tex; h = h + th * tk * S; ao = ao * ta
        if cuts:
            g = np.zeros((H, W), np.uint8)
            for q in cuts: cv2.polylines(g, [np.round(smooth(s.T(q), 10, False) * S * 16).astype(np.int32)], False, 255, max(1, int(cw * S)), cv2.LINE_AA, 4)
            gf = cv2.GaussianBlur(g, (0, 0), .8 * S).astype(np.float32) / 255; h = h - gf * 7 * S; ao = ao * (1 - .55 * gf)
        c = np.broadcast_to(hexc(col), (H, W, 3)) if isinstance(col, str) else col
        if col2 is not None: k = np.clip((YY / S - col2[1]) / (col2[2] - col2[1]), 0, 1)[..., None]; c = c * (1 - k) + hexc(col2[0]) * k
        s.put(s.light(h, c, m, spec=spec, rim=rim, ao=ao, amb=amb, gl=glow), m, ink, shadow)
    def tube(s, pts, col, belly=None, bw=(-1.0, -.1), sz=11, tk=1.0, ink=3.2, plates=9, spec=.35, mark=None, rings=False, shadow=.55, rim=None, amb=.30, coil=False):
        """管狀身體：pts=[(x,y,半徑)…]；belly=腹甲顏色，bw=腹甲在截面上的範圍（-1..1）；mark(u,v)=花紋遮罩與顏色"""
        P = np.array(pts, np.float32); xy = s.T(P[:, :2]); q = smooth(np.concatenate([xy, P[:, 2:3] * s.sc], 1), 30, False); xy, R = q[:, :2] * S, q[:, 2] * S; n = len(xy)
        seg = np.linalg.norm(np.diff(xy, axis=0), axis=1); U = np.concatenate([[0], np.cumsum(seg)]); tan = np.gradient(xy, axis=0); tan /= np.linalg.norm(tan, axis=1, keepdims=True) + 1e-6
        best = np.full((H, W), 9., np.float32); u = np.zeros((H, W), np.float32); v = np.zeros((H, W), np.float32); rr = np.ones((H, W), np.float32)
        for i in range(n - 1):                               # 後面的節段蓋過前面的，盤起來時才有前後
            a, b = xy[i], xy[i + 1]; ra, rb = R[i], R[i + 1]; mr = max(ra, rb) + 4; x0, x1 = int(max(0, min(a[0], b[0]) - mr)), int(min(W, max(a[0], b[0]) + mr)); y0, y1 = int(max(0, min(a[1], b[1]) - mr)), int(min(H, max(a[1], b[1]) + mr))
            if x1 <= x0 or y1 <= y0: continue
            X, Y = XX[y0:y1, x0:x1], YY[y0:y1, x0:x1]; dx, dy = b - a; L = dx * dx + dy * dy + 1e-6; t = np.clip(((X - a[0]) * dx + (Y - a[1]) * dy) / L, 0, 1); px, py = X - a[0] - dx * t, Y - a[1] - dy * t; r = ra + (rb - ra) * t; d = np.hypot(px, py) / np.maximum(r, .5)
            sg = np.sign(dx * py - dy * px); w = d < np.minimum(1.02, best[y0:y1, x0:x1] + (.0 if True else 0)); w = w | ((u[y0:y1, x0:x1] < U[i] - 2.6 * mr) & (d < 1.0)) if coil else w
            best[y0:y1, x0:x1][w] = d[w]; u[y0:y1, x0:x1][w] = (U[i] + seg[i] * t)[w]; v[y0:y1, x0:x1][w] = (d * sg)[w]; rr[y0:y1, x0:x1][w] = r[w]
        v = np.clip(v * s.fx, -1, 1); m = (np.clip((1.0 - best) * rr + .5, 0, 1) * 255).astype(np.uint8)
        z = np.sqrt(np.clip(1 - v * v, 0, 1)); h = z * rr; col_ = np.broadcast_to(hexc(col), (H, W, 3)).copy() if isinstance(col, str) else col.copy(); ao = np.ones((H, W), np.float32)
        ang = np.arcsin(v) / 1.5708
        if rings and sz: ph = u / (sz * S) % 1; h = h + (np.sin(ph * np.pi) ** .6) * 2.6 * S * tk; ao = ao * (.55 + .45 * np.clip(np.minimum(ph, 1 - ph) * 7, 0, 1))
        elif sz: th, ta = scales(u / S, ang * rr / S * 1.35, sz); h = h + th * tk * S * np.clip(z * 1.6, .25, 1); ao = ao * ta
        if mark is not None: k, c2 = mark(u / S, ang, U[-1] / S); col_ = col_ * (1 - k[..., None]) + hexc(c2) * k[..., None]
        if belly is not None:
            k = np.clip((ang - bw[0]) * 14, 0, 1) * np.clip((bw[1] - ang) * 14, 0, 1); ph = (u / S / plates + (ang - np.mean(bw)) ** 2 * 1.3) % 1; bh = z * rr + ph ** 1.4 * 3.4 * S; ba = .45 + .55 * np.clip(np.minimum(ph * 9, (1 - ph) * 16), 0, 1); K = k[..., None]
            h = h * (1 - k) + bh * k - np.exp(-((ang - bw[1]) * 16) ** 2) * 2.5 * S; ao = ao * (1 - k) + ba * k; col_ = col_ * (1 - K) + hexc(belly) * K
        s.put(s.light(h, col_, m, spec=spec, rim=rim, ao=ao, amb=amb), m, ink, shadow); return u / S, ang, m
    def horn(s, pts, col='#d9c3a0', sz=8, tip=None, **k): return s.tube(pts, col, sz=sz, rings=True, spec=.25, tk=k.pop('tk', .8), **k)
    def line(s, pts, col, w=2.0, sm=True, a=1.0, glow=0):
        p = s.T(pts); p = smooth(p, 10, False) if sm else p; m = np.zeros((H, W), np.uint8); cv2.polylines(m, [np.round(p * S * 16).astype(np.int32)], False, 255, max(1, int(round(w * S))), cv2.LINE_AA, 4); mf = m.astype(np.float32) / 255 * a
        if glow: g = cv2.GaussianBlur(mf, (0, 0), glow * S); s.add(g * 1.6, col)
        s.rgb = s.rgb * (1 - mf[..., None]) + hexc(col) * mf[..., None]; s.a = np.maximum(s.a, mf)
    def add(s, k, col, alpha=True):
        s.rgb = np.clip(s.rgb + np.clip(k, 0, 1)[..., None] * hexc(col), 0, 1)
        if alpha: s.a = np.maximum(s.a, np.clip(k * 1.1, 0, 1))
    def glow(s, x, y, r, col, k=.8, alpha=False):
        (x, y), = s.T([[x, y]]); s.add(np.exp(-((XX / S - x) ** 2 + (YY / S - y) ** 2) / (2 * r * r)) * k * (1 if alpha else np.clip(s.a, 0, 1)), col, alpha)
    def fill(s, pts, col, a=1.0, sm=True, ink=0): m = s.mask(pts, sm); s.put(np.broadcast_to(hexc(col), (H, W, 3)), (m * a).astype(np.uint8), ink, 0)
    def flame(s, x, y, ang, ln, w, cols=('#c83a10', '#ff8a1e', '#ffe08a'), seed=1, alpha=True):
        """一道噴出去的火：外焰、中焰、內焰三層，邊緣帶火舌"""
        g = np.random.default_rng(seed); a = np.deg2rad(ang)
        for k, c in enumerate(cols):
            f = 1 - k * .27; n = 9; up, dn = [], []
            for i in range(n + 1):
                t = i / n; ww = w * f * (.25 + .95 * t ** .7) * (1 - t ** 5) * (1 + (.34 if i % 2 else -.16) * g.uniform(.5, 1)); d = ln * (1 - k * .14) * t
                up.append([d - (0 if i % 2 else ww * .35), -ww]); dn.append([d - (ww * .35 if i % 2 else 0), ww])
            p = np.array(up + [[ln * (1 - k * .14) * 1.06, 0]] + dn[::-1]); q = np.stack([x + p[:, 0] * np.cos(a) - p[:, 1] * np.sin(a), y + p[:, 0] * np.sin(a) + p[:, 1] * np.cos(a)], 1); m = cv2.GaussianBlur(s.mask(q, raw=True), (0, 0), (1.2 + k * 1.2) * S).astype(np.float32) / 255
            if k == 0: s.add(cv2.GaussianBlur(m, (0, 0), 14 * S) * .55, c, alpha)
            s.rgb = s.rgb * (1 - m[..., None]) + np.clip(hexc(c) * (1 + .10 * NOISE[..., None]), 0, 1) * m[..., None]; s.a = np.maximum(s.a, m)
    def under(s, fn):                                        # 畫在目前內容後面
        o = Art(); o.rim, o.rimk = s.rim, s.rimk; fn(o); a = s.a[..., None]; s.rgb = o.rgb * (1 - a) + s.rgb * (1 if False else a) if False else np.where(a > 0, s.rgb * a + o.rgb * (1 - a), o.rgb); s.a = np.maximum(s.a, o.a)
    def out(s, fade=14):
        a = s.a.copy(); rgb = np.clip(s.rgb, 0, 1); g = rgb.mean(2, keepdims=True); rgb = np.clip(g + (rgb - g) * 1.12, 0, 1)
        im = np.dstack([rgb, a]); im[..., :3] *= im[..., 3:]; im = cv2.resize(im, (W // S, H // S), interpolation=cv2.INTER_AREA); al = np.maximum(im[..., 3:], 1e-4); im[..., :3] /= al; return (np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)
def scales(u, v, sz):
    """疊瓦鱗片：每片蓋住下一排，回傳高度與縫隙陰影"""
    p, q = u / sz, v / sz; h = np.full(u.shape, -9., np.float32); ao = np.ones(u.shape, np.float32); r0 = np.floor(p)
    for k in (1, 0, -1):
        row = r0 + k; off = (row % 2) * .5; c = np.floor(q - off + .5) + off; dv = q - c; du = p - row; d = np.sqrt((du - .15) ** 2 * .62 + (dv * 1.12) ** 2); ins = (d < .74) & (du > -.6); hh = (1 - d / .74) * .9 + du * 1.5
        take = ins; h = np.where(take, hh, h); ao = np.where(take, .42 + .58 * np.clip((.74 - d) * 9, 0, 1), ao)
    h = np.where(h < -5, 0, h); return cv2.GaussianBlur(h.astype(np.float32), (0, 0), .7) * 2.4, cv2.GaussianBlur(ao.astype(np.float32), (0, 0), .6)
def planar(s, ang=0, sz=11):
    a = np.deg2rad(ang + s.ang) ; X, Y = XX / S, YY / S; return scales(X * np.cos(a) + Y * np.sin(a), -X * np.sin(a) + Y * np.cos(a), sz)
def sheet(fn, name):
    """四種表情排成 2×2：n s / a o"""
    ims = [fn(ex) for ex in 'nsao']; o = np.zeros((H // S * 2, W // S * 2, 4), np.uint8)
    for i, im in enumerate(ims): y, x = (i // 2) * (H // S), (i % 2) * (W // S); o[y:y + H // S, x:x + W // S] = im
    cv2.imwrite(f'{name}.png', cv2.cvtColor(o, cv2.COLOR_RGBA2BGRA)); return o

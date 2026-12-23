from paint import *
def rot(p, a, c=(14, 32)): a = np.deg2rad(a); x, y = p[0] - c[0], p[1] - c[1]; return [x * np.cos(a) - y * np.sin(a) + c[0], x * np.sin(a) + y * np.cos(a) + c[1]]
def mouth(up, dn, sn=1.0):                                    # 口腔：沿上顎走到前段，往內凹回來，再沿下顎回去
    A, B = rot([122 * sn, 40], up), rot([118 * sn, 58], dn); M = [(A[0] + B[0]) / 2 - 34, (A[1] + B[1]) / 2]; q = [[(1 - t) ** 2 * A[0] + 2 * t * (1 - t) * M[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * M[1] + t * t * B[1]] for t in np.linspace(0, 1, 12)]
    return [[10, 26], rot([60, 30], up)] + q + [rot([60, 62], dn), [10, 50]]
def dragon_head(A, C, j=0, eye='#ffc23a', gl=0, brow=0, fire=0, tongue=0, horns=True, teeth=True, sz=8, spikes=True, beard=False, snout=1.0):
    """側臉龍頭，面向右；原點在後腦，嘴尖約 (150,40)。j=嘴張開的角度"""
    up = -j * .34; dn = j * .66
    # 口腔
    if j > 4:
        A.fill(mouth(up, dn, snout), '#3a0a12', ink=2, sm=False)
        if fire: x = A.T([[70, 52 + j * .3]])[0]; A.glow(72, 50 + j * .3, 22 + fire * 14, '#ff7a1a', .9); A.glow(62, 50 + j * .25, 10 + fire * 7, '#fff0a0', 1.0)
        if tongue: A.tube([(44, 58 + j * .3, 6), (84, 56 + j * .55, 7), (116, 52 + j * .75, 5), (140, 62 + j * .75, 1.5)], '#c0304a', sz=0, ink=2, spec=.5)
    # 下顎
    A.pre = (dn, 14, 32)
    if j > 4 and teeth:
        for i, x in enumerate([58, 72, 86, 100, 114, 126]): t = 9 if i in (4,) else 7; A.fill([[x * snout - 3.4, 54], [x * snout + .5, 54 - t - (6 if i == 5 else 0)], [x * snout + 3.6, 54]], '#fff3d8', sm=False, ink=1.2)
    A.blob([[2, 22], [34, 40], [72, 49], [116 * snout, 49], [136 * snout, 46], [139 * snout, 56], [122 * snout, 66], [92, 70], [56, 80], [18, 74], [-10, 52]], C['d'], r=15, tex=planar(A, 20, sz), tk=.7)
    if beard:
        for x, l in ((30, 30), (50, 40), (72, 36), (94, 26)): A.tube([(x, 68, 6), (x - 8, 68 + l * .6, 4), (x - 20, 68 + l, .8)], beard, sz=0, ink=2.4)
    if spikes:
        for x, y, l in ((10, 58, 24), (30, 70, 20)): A.horn([(x, y, 6), (x - l * .6, y + 5, 4), (x - l, y + 2, .6)], C['h'], sz=5, ink=2.4)
    A.pre = (up, 14, 32)
    # 上顎牙
    if teeth:
        for i, x in enumerate([64, 78, 92, 106, 120, 132]): t = (13 if i in (3, 4) else 8) if j > 4 else (6 if i in (4,) else 0); (A.fill([[x * snout - 3.8, 44], [x * snout + .6, 46 + t], [x * snout + 4, 43]], '#fff3d8', sm=False, ink=1.3) if t else None)
    # 上半顆頭
    skull = [[-14, 18], [-6, -14], [22, -34], [54, -32], [78, -16], [106, -10], [132 * snout, -4], [146 * snout, 12], [146 * snout, 30], [134 * snout, 42], [104, 46], [70, 44], [40, 52], [10, 50]]
    A.blob(skull, C['a'], r=26, tex=planar(A, 8, sz), tk=.8, cuts=[[[44, 48], [70, 40], [104, 42], [134 * snout, 37]], [[96, -8], [104, 8], [128 * snout, 6]]], cw=1.6)
    A.blob([[60, 34], [92, 32], [140 * snout, 26], [146 * snout, 31], [136 * snout, 42], [104, 46], [72, 45]], C['l'], r=7, ink=0, shadow=0, tex=planar(A, 0, 6), tk=.5, spec=.2)
    A.fill([[128 * snout, 12], [137 * snout, 8], [141 * snout, 14], [133 * snout, 18]], '#1a0508')
    # 鼻樑脊、顴骨、眉骨
    for x, y in (((98, -11), (112, -8), (126 * snout, -5)) if spikes else ()): A.horn([(x + 3, y + 3, 7), (x - 3, y - 6, 4.5), (x - 12, y - 13, .6)], C['h'], sz=4, ink=2)
    A.blob([[2, 20], [26, 14], [48, 22], [40, 38], [14, 44], [-8, 36]], C['a'], r=15, ink=1.4, tex=planar(A, -20, sz), tk=.8, shadow=.3)
    ey = 2; A.fill([[48, ey + 3], [64, ey - 10 + brow * 2], [84, ey + 1 + brow], [69, ey + 11]], '#140308', ink=2.2)
    A.fill([[52, ey + 3], [65, ey - 7 + brow * 2], [81, ey + 1 + brow], [68, ey + 9]], eye); A.fill([[67, ey - 7], [71, ey + 1], [67.5, ey + 9], [64, ey + 1]], '#1a0408') if not gl > 1.2 else None; A.fill([[61, ey - 2], [64, ey - 3], [64, ey]], '#ffffff')
    if gl: A.glow(67, ey + 1, 5 + gl * 5, eye, .75 * min(1, gl)); A.glow(67, ey + 1, 16 + gl * 8, eye, .3 * min(1, gl))
    A.blob([[36, -14 - brow], [58, -20], [82, -10 + brow * 3], [92, 0 + brow * 2.4], [74, -3 + brow * 2.4], [54, -4 + brow], [40, 0]], C['l'], r=8, ink=2.4, tex=planar(A, 0, 6), tk=.5)
    A.pre = None

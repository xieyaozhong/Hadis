from heads import *
RED = dict(a='#c22a22', d='#8e1a1e', l='#e0503a', b='#e9a53c', h='#e6cfa2'); WHT = dict(a='#cfdcea', d='#8ea6c2', l='#eef5fb', b='#8fc0e6', h='#6d86a8')
def draw(ex):
    A = Art(); j = dict(n=0, s=11, a=16, o=36)[ex]; br = dict(n=0, s=0, a=2.4, o=1.6)[ex]; g = dict(n=.2, s=.4, a=1.3, o=1)[ex]
    # 白龍在後、面向左；紅龍在前、面向右，脖子交纏
    def horns(C, k=1):
        for p in ([(8, -20, 11), (-24, -46, 9), (-66, -58, 6), (-88, -50, 1)], [(30, -28, 10), (8, -62, 8), (-28, -86, 5), (-66, -92, 1)]): A.horn(p, C['h'], sz=8)
        for p in ([(-6, 10, 9), (-34, 2, 6), (-62, 8, 1)], [(-6, 32, 9), (-32, 32, 6), (-58, 44, 1)], [(2, 46, 8), (-20, 54, 5), (-40, 70, 1)]): A.horn(p, C['a'], sz=6, ink=2.6)
    A.rim = hexc('#9fd8ff'); A.rimk = .8
    for x, y in ((452, 372), (458, 426), (452, 480), (438, 532)): A.horn([(x - 34, y + 8, 11), (x - 6, y - 8, 8), (x + 18, y - 30, 1)], WHT['h'], sz=7)
    A.tube([(270, 660, 96), (344, 560, 86), (384, 470, 70), (390, 402, 56), (370, 350, 46), (350, 322, 42)], WHT['a'], belly=WHT['b'], bw=(-1.0, -.12), sz=15, plates=17)
    A.ox, A.oy = 354, 306; A.fx = -1; A.sc = 1.06; A.ang = -2 if ex != 'o' else 4; horns(WHT); dragon_head(A, WHT, j=j * .9, eye='#6fe0ff', gl=g, brow=br, tongue=ex in 'so')
    if ex == 'o':
        A.flame(276, 366, 168, 128, 26, ('#2f6fd0', '#8fd8ff', '#ffffff'), 3)
    A.ox = A.oy = 0; A.fx = 1; A.sc = 1; A.ang = 0
    A.rim = hexc('#ffb347'); A.rimk = .95
    for x, y in ((40, 236), (22, 292), (16, 350), (22, 410), (36, 470)): A.horn([(x + 34, y + 8, 12), (x + 2, y - 8, 9), (x - 20, y - 34, 1)], RED['h'], sz=7)
    A.tube([(250, 680, 108), (166, 570, 96), (106, 460, 80), (84, 350, 64), (92, 250, 54), (118, 178, 46), (132, 150, 42)], RED['a'], belly=RED['b'], bw=(.12, 1.0), sz=15, plates=18)
    A.ox, A.oy = 124, 128; A.sc = 1.24; A.ang = 4 if ex != 'o' else -8; horns(RED); dragon_head(A, RED, j=j, eye='#ffd23a', gl=g, brow=br, fire=1 if ex == 'o' else 0, tongue=ex in 's')
    if ex == 'o':
        A.flame(214, 182, 6, 236, 36, seed=5)
    A.ox = A.oy = 0; A.sc = 1; A.ang = 0
    return A.out()
if __name__ == '__main__': sheet(draw, 'ddraig')

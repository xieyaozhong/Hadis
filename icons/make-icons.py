# 舊版像素風圖示。執行 python3 icons/make-icons.py 時另存為 pixel-*，保留目前的凱爾立繪版。
# HADIS 的 PWA 圖示：像素風的三石門、門內的彼世綠光、門前的主角。邏輯解析度 64（可遮罩版 80），再整數倍放大。
from PIL import Image, ImageDraw
import math, sys
def scene(N):
    o = (N - 64) // 2; im = Image.new('RGBA', (N, N), (8, 20, 17, 255)); d = ImageDraw.Draw(im); px = im.putpixel
    for y in range(N):
        for x in range(N):
            k = max(0, 1 - math.hypot(x - N / 2, y - N / 2 + 2) / (N * 0.62)); k = round(k * 5) / 5
            px((x, y), (int(8 + 16 * k), int(20 + 54 * k), int(17 + 38 * k), 255))
    fy = o + 53
    for y in range(fy, N):
        for x in range(N):
            c = (34, 44, 46) if ((x // 8) + (y - fy) // 6) % 2 else (42, 54, 56)
            if (y - fy) % 6 == 0 or x % 8 == 0: c = (20, 27, 29)
            px((x, y), c + (255,))
    for y in range(13, 53):                                   # 門洞裡的彼世綠光
        k = (y - 13) / 40
        for x in range(12, 52):
            e = 1 - abs(x - 31.5) / 21; a = min(1, 0.35 + k * 0.75) * max(0.45, e)
            px((o + x, o + y), (int(30 + 110 * a), int(80 + 170 * a), int(64 + 130 * a), 255))
    def stone(x0, y0, x1, y1):
        x0 += o; x1 += o; y0 += o; y1 += o
        d.rectangle([x0 - 1, y0 - 1, x1 + 1, y1 + 1], fill=(18, 14, 24, 255)); d.rectangle([x0, y0, x1, y1], fill=(108, 122, 128, 255)); d.rectangle([x0, y0, x0 + 1, y1], fill=(156, 170, 176, 255)); d.rectangle([x1 - 2, y0, x1, y1], fill=(72, 84, 90, 255)); d.rectangle([x0, y1 - 1, x1, y1], fill=(58, 68, 74, 255))
    stone(4, 13, 11, 54); stone(52, 13, 59, 54); stone(2, 3, 61, 12)
    moss = (79, 154, 90, 255); d.rectangle([o + 4, o + 2, o + 17, o + 3], fill=moss); d.rectangle([o + 44, o + 2, o + 58, o + 3], fill=moss); d.point([(o + 8, o + 4), (o + 50, o + 4), (o + 6, o + 14), (o + 56, o + 14)], fill=moss)
    gold = (242, 193, 74, 255)                               # 楣石上的金色三螺旋
    for k in range(3):
        a0 = -math.pi / 2 + k * 2 * math.pi / 3; cx = 31.5 + math.cos(a0) * 2.1; cy = 7.6 + math.sin(a0) * 2.1
        for i in range(24):
            t = i / 23; a = a0 + math.pi + t * 4.2; r = 2.1 * (1 - t * 0.8); px((o + int(round(cx + math.cos(a) * r)), o + int(round(cy + math.sin(a) * r))), gold)
    sh = Image.new('RGBA', (N, N), (0, 0, 0, 0)); ImageDraw.Draw(sh).ellipse([o + 19, o + 57, o + 45, o + 62], fill=(0, 0, 0, 120)); im.alpha_composite(sh)
    kn = Image.open('icons/cael.png').convert('RGBA'); kn = kn.crop(kn.getbbox()); kn = kn.resize((kn.width * 2, kn.height * 2), Image.NEAREST)   # 主角凱爾（遊戲內程式繪製的像素圖，由 PX.sprite('cael') 匯出）
    halo = Image.new('RGBA', (N, N), (0, 0, 0, 0)); m = kn.split()[3]                      # 主角外圍一圈深色描邊，從光裡跳出來
    kx = o + 32 - kn.width // 2; ky = o + 61 - kn.height
    for dx, dy in [(-1, 0), (1, 0), (0, -1), (0, 1)]: halo.paste((18, 14, 24, 255), (kx + dx, ky + dy), m)
    im.alpha_composite(halo); im.alpha_composite(kn, (kx, ky))
    return im
a = scene(64); m = scene(80)
def save(img, size, name, pad=0):
    inner = size - pad * 2; r = img.resize((inner, inner), Image.NEAREST)
    if pad: bg = Image.new('RGBA', (size, size), img.getpixel((0, 0))); bg.alpha_composite(r, (pad, pad)); r = bg
    r.convert('RGB').save('icons/pixel-' + name, optimize=True)
save(a, 512, 'icon-512.png'); save(a, 192, 'icon-192.png'); save(m, 512, 'icon-maskable-512.png', 16); save(m, 192, 'icon-maskable-192.png', 16); save(a, 180, 'apple-touch-icon.png'); save(a, 32, 'favicon-32.png'); save(a, 16, 'favicon-16.png')

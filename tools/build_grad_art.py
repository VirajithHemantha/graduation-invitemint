"""Cuts the supplied graduation sheets (public/graduation/) into optimised WebP sprites in static/art/.
Run from the project root:  python tools/build_grad_art.py   (needs pillow, numpy, opencv-python)
"""
import json, pathlib
import cv2, numpy as np
from PIL import Image

SRC, OUT = pathlib.Path('public/graduation'), pathlib.Path('static/art')
OUT.mkdir(parents=True, exist_ok=True)
sizes = {}

def load(n): return np.array(Image.open(SRC / f'{n}.png').convert('RGBA'))

KEEP = ['book', 'cal-sprig', 'calendar', 'cap-gold', 'cap1', 'cap2', 'cap3', 'cap5', 'cap6', 'capA-body', 'capA-tassel', 'capB-body', 'capB-tassel', 'cert-bot', 'cert-mid', 'cert-roll', 'cert-roller', 'cert-top', 'clock-mini', 'curtain', 'desk-base', 'desk-page', 'dove0', 'dove4', 'gift-base', 'gift-bow-l', 'gift-bow-r', 'gift-lid', 'gift-open', 'glint', 'hall', 'hero', 'holder', 'laurel-bow', 'laurel-l', 'laurel-r', 'library', 'logo-uom', 'page-bot', 'page-mid', 'page-top', 'paper', 'pen', 'pin', 'pin-base', 'ribbon0', 'ribbon1', 'ribbon3', 'ribbon4', 'ribbon5', 'ring', 'sunset', 'time-bot', 'time-mid', 'time-top', 'wreath']

def save(name, arr, maxw=None, q=86):
    if name not in KEEP: return  # cut, but not used by the site
    im = Image.fromarray(arr)
    if maxw and im.width > maxw: im = im.resize((maxw, round(im.height * maxw / im.width)), Image.LANCZOS)
    im.save(OUT / f'{name}.webp', quality=q, alpha_quality=92, method=4)
    sizes[name] = im.size

def trim(a, t=10):
    ys, xs = np.where(a[..., 3] > t)
    return a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

def hard(a, lo=14):
    """Drop the faint haze round a sprite and re-stretch its alpha."""
    o = a.copy(); o[..., 3] = np.clip((a[..., 3].astype(float) - lo) * 255 / (247 - lo), 0, 255).astype('uint8'); return o

def cut(sheet, x, y, w, h, lo=14, join=5):
    """Crop one sprite, dropping blobs that belong to a neighbour (they touch the crop edge)."""
    c = hard(sheet, lo)[y:y + h, x:x + w]
    m = cv2.dilate((c[..., 3] > 40).astype('uint8'), np.ones((join, join)))
    n, lab, st, cen = cv2.connectedComponentsWithStats(m)
    big = st[1:, 4].max() if n > 1 else 0
    for k in range(1, n):
        x0, y0, ww, hh, area = st[k]
        if area < big * .5 and (x0 <= 1 or y0 <= 1 or x0 + ww >= w - 1 or y0 + hh >= h - 1): c[..., 3][lab == k] = 0
    return trim(c)

def poly(shape, pts, soft=0):
    m = np.zeros(shape[:2], 'uint8'); cv2.fillPoly(m, [np.array(pts, 'int32')], 255, cv2.LINE_AA)
    if soft: m = cv2.GaussianBlur(m, (0, 0), soft)
    return m.astype(float) / 255

def mul(a, m): o = a.copy(); o[..., 3] = (a[..., 3] * m).astype('uint8'); return o

def inpaint(a, mask, r=5):
    o = a.copy(); o[..., :3] = cv2.inpaint(a[..., :3], (mask > .5).astype('uint8') * 255, r, cv2.INPAINT_TELEA); return o

def caps():
    s = hard(load('Eight Floating Gold-Tasseled Graduation Caps'))
    boxes = [(10, 110, 470, 330), (490, 130, 408, 325), (955, 105, 380, 355), (1335, 30, 425, 350),
             (15, 520, 460, 340), (462, 540, 410, 300), (890, 475, 435, 350), (1360, 500, 385, 360)]
    for i, b in enumerate(boxes): save(f'cap{i}', cut(s, *b), 300, 88)
    # three caps get a separate tassel so it can swing: [box, tassel outline, joint]
    for name, (x, y, w, h), pts in [
        ('capA', boxes[0], [(383, 228), (408, 228), (414, 262), (446, 440), (345, 440), (369, 325), (376, 265)]),
        ('capB', boxes[5], [(794, 634), (817, 634), (824, 668), (868, 842), (766, 842), (779, 700), (787, 668)])]:
        c = s[y:y + h, x:x + w]; m = poly(c.shape, [(px - x, py - y) for px, py in pts])
        ys, xs = np.where(c[..., 3] > 10); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        print(name, 'joint %', round((396 - x - x0) / (x1 - x0) * 100, 1) if name == 'capA' else round((805.5 - x - x0) / (x1 - x0) * 100, 1), round(((236 if name == 'capA' else 641) - y - y0) / (y1 - y0) * 100, 1))
        save(name + '-body', mul(c, 1 - m)[y0:y1, x0:x1], q=92); save(name + '-tassel', mul(c, m)[y0:y1, x0:x1], q=92)

def stickers():
    s = load('Elegant Gold Graduation Celebration Sticker Sheet')
    L = 150
    save('scroll-rolled', cut(s, 44, 8, 462, 156, L))
    save('scroll-small', cut(s, 8, 150, 520, 372, L))
    save('tassel', cut(s, 490, 8, 180, 460, L))
    for i, b in enumerate([(695, 6, 225, 226), (940, 30, 285, 170), (1195, 8, 335, 214), (685, 212, 230, 246), (978, 230, 255, 222), (1262, 210, 250, 240)]): save(f'dove{i}', cut(s, *b, 160))
    for i, b in enumerate([(48, 520, 505, 84), (570, 472, 446, 134), (1015, 476, 455, 120), (20, 610, 460, 104), (540, 603, 420, 110), (982, 578, 472, 134)]): save(f'ribbon{i}', cut(s, *b, L))
    save('laurel-l', cut(s, 14, 718, 178, 274, L)); save('laurel-r', cut(s, 206, 718, 158, 274, L))
    save('laurel-bow', cut(s, 362, 718, 276, 280, L)); save('wreath', cut(s, 636, 708, 284, 260, L))
    save('curl1', cut(s, 1030, 712, 85, 155, L)); save('curl2', cut(s, 1150, 710, 92, 118, L)); save('star', cut(s, 1250, 725, 70, 72, L)); save('flake', cut(s, 966, 720, 45, 54, L))
    g = s[867:967, 995:1095].copy(); yy, xx = np.mgrid[:100, :100]; g[..., 3] = (g[..., 3] * np.clip(1.15 - np.hypot(xx - 50, yy - 49) / 46, 0, 1)).astype('uint8'); save('glint', hard(g, 70))

def logo():
    s = hard(load('Golden University Crest with Laurel Wreath'), 6)
    n, lab, st, cen = cv2.connectedComponentsWithStats((s[..., 3] > 20).astype('uint8'))
    inside = np.zeros(lab.shape, bool)
    for k in range(1, n):
        x, y, w, h, a = st[k]
        if x > 300 and x + w < 1000 and y > 70 and y + h < 985: inside |= lab == k
    near = cv2.dilate(inside.astype('uint8'), np.ones((3, 3))) > 0
    save('logo-uom', trim(mul(s, near)), 520, 94)
    ring = mul(s, ~near); H, W = lab.shape
    save('ring', ring, 900)  # untrimmed: keeps the centre easy to line up

def scroll():
    s = hard(load('Ornate Gold-Trimmed Certificate Scroll'))
    # three slices so the sheet can be any height; the middle slice stretches
    save('cert-top', s[:300], q=88); save('cert-mid', s[300:880], q=84); save('cert-bot', s[880:], q=88)
    m = np.zeros(s.shape[:2]); m[1300:] = 1
    cv2.circle(m, (540, 1296), 63, 1, -1); m[1293:1300, :155] = 1; m[1293:1300, 930:] = 1
    yy, xx = np.mgrid[:s.shape[0], :s.shape[1]]; m[(s[..., 2] > s[..., 0]) & (yy < 1330) & (np.abs(xx - 540) > 64)] = 0
    save('cert-roller', mul(s, m)[1230:], q=88)
    top = s[:135].copy(); top[122:, 125:965, 3] = 0
    save('cert-roll', top, q=88)

def desk():
    s = hard(load('Elegant Gold-Accented Study Still Life-2'))
    right = [(866, 505), (880, 488), (920, 462), (975, 440), (1040, 430), (1120, 432), (1175, 424), (1222, 409), (1250, 420), (1262, 452), (1300, 460), (1352, 580), (1410, 572), (1440, 590), (1436, 620), (1400, 650), (1536, 870), (1530, 895), (1330, 925), (1075, 958), (1030, 958), (1026, 895), (965, 720)]
    m = poly(s.shape, right)
    b = mul(s, 1 - m); b[430:700, 1190:, 3] = 0; b[930:, 960:, 3] = 0; save('desk-base', b, 900); save('desk-page', mul(s, m), 900)
    t = hard(load('Luxury Academic Workspace Still Life-3')); save('thesis', t, 960)

def guestbook():
    s = hard(load('Elegant Navy Graduation Guestbook'))
    save('book', s, 1400, 88)
    # the left page alone, sliced so a phone-sized form can make it as tall as it needs
    save('page-top', s[:450, :768], q=88); save('page-mid', s[450:640, :768], q=84); save('page-bot', s[640:, :768], q=88)
    g = hard(load('Elegant Gold Graduation Frame')); save('frame', g, 760)

def podium():
    """The podium with its cap taken away, so a separate cap can rise above it."""
    s = hard(load('Golden Graduation Cap and Diploma Display-4'))
    cap = poly(s.shape, [(286, 383), (300, 366), (812, 146), (960, 205), (1010, 200), (1055, 232), (1232, 314), (1230, 347), (1095, 398), (1115, 470), (1200, 742), (1150, 756), (993, 754), (1012, 640), (1008, 598), (858, 573), (850, 557), (810, 541), (775, 552), (735, 582), (706, 580), (700, 545), (650, 505), (612, 505), (597, 540), (480, 534), (300, 400)])
    v = s[..., :3].max(-1); dark = np.zeros(cap.shape); dark[470:625, 470:1020] = v[470:625, 470:1020] < 92
    cap = np.maximum(cap, cv2.dilate(dark, np.ones((4, 4))))
    a = s.copy(); a[..., 3] = (s[..., 3] * (1 - cap)).astype('uint8')
    hole = (cap > .02) & (np.arange(s.shape[0])[:, None] > 690) & (np.arange(s.shape[1])[None] > 985)
    a = inpaint(a, hole.astype(float), 9); a[..., 3][hole] = 255
    save('podium', a, 1000)

def gateway(): save('gateway', hard(load('Ornate University Gateway with Laurel Emblem')), 1100)

def clean_face(a, c, r, corridors, fit):
    """Remove painted clock hands: the dial is re-lit from a smooth fit of its own clean pixels."""
    H, W = a.shape[:2]; yy, xx = np.mgrid[:H, :W]; d = np.hypot(xx - c[0], yy - c[1])
    m = (d < r).astype(float)
    for p in corridors: m = np.maximum(m, poly(a.shape, p))
    rgb = a[..., :3].astype(float); u, v = (xx - c[0]) / r, (yy - c[1]) / r
    ok = (d < fit) & (rgb[..., 0] > 215) & (rgb[..., 2] > 140)
    B = lambda s: np.stack([np.ones(s.sum()), u[s], v[s], u[s] * v[s], u[s] ** 2, v[s] ** 2], 1)
    k, *_ = np.linalg.lstsq(B(ok), rgb[ok], rcond=None)
    full = np.ones((H, W), bool); f = (B(full) @ k).reshape(H, W, 3) + np.random.default_rng(1).normal(0, 1.2, (H, W, 1))
    m = cv2.GaussianBlur(m, (0, 0), 1)[..., None]; o = a.copy(); o[..., :3] = np.clip(rgb * (1 - m) + f * m, 0, 255); return o

def icons():
    raw = load('Luxury Graduation Icons Collection'); s = hard(raw, 40)
    # countdown holder: the cap is lifted off (a cap bounces above it separately); the scroll behind
    # it is rebuilt from its own visible left side, mirrored
    x0, y0, w, h, cx, R = 44, 100, 656, 575, 328, 215
    c = s[y0:y0 + h, x0:x0 + w].copy(); L = c[:R, :cx].copy(); a = 126
    L[:98, a:] = cv2.resize(c[:98, a:188], (cx - a, 98), interpolation=cv2.INTER_LINEAR)
    for y in range(98, R): L[y, 200:] = c[y, 194:200].mean(0)
    L[:11, 118:, 3] = 0
    top = np.concatenate([L, L[:, ::-1]], 1).astype(float); f = np.clip((R - np.arange(R)) / 30, 0, 1)[:, None, None]
    c[:R] = top * f + c[:R] * (1 - f); save('holder', trim(c), 560, 88)
    save('capicon', cut(s, 1072, 362, 405, 275)); calendar(s)
    # location pin and its base
    pm = poly(s.shape, [(820, 335), (985, 335), (981, 420), (964, 464), (929, 525), (907, 560), (904, 560), (881, 530), (841, 473), (821, 420)])
    hole = cv2.dilate(pm, np.ones((11, 11))); b = s.copy(); yy, xx = np.mgrid[:s.shape[0], :s.shape[1]]
    e = lambda a_, b_, cy: ((xx - 899) / a_) ** 2 + ((yy - cy) / b_) ** 2
    outer, inner = e(115, 43, 561) < 1, e(96.5, 32, 559.5) < 1
    b = inpaint(b, hole * inner, 8); rim = (hole > .02) & outer & ~inner
    t = np.clip((yy - 518) / 11., 0, 1)[..., None]; g = np.array([232, 178, 82]) * (1 - t) + np.array([164, 104, 30]) * t
    b[..., :3] = np.where(rim[..., None], g, b[..., :3]).astype('uint8')
    b[..., 3] = np.where(hole > .02, np.where(outer, 255, 0), b[..., 3])
    save('pin-base', trim(b[415:635, 755:1035])); save('pin', trim(mul(s, pm)))
    k = clean_face(s, (1285.5, 176), 60, [[(1228, 136), (1240, 138), (1290, 170), (1280, 182)], [(1290, 168), (1325, 136), (1357, 123), (1359, 129), (1342, 142), (1330, 152), (1292, 182)]], 78)
    save('clock-mini', cut(k, 1105, 5, 360, 342))
    save('pen', cut(s, 34, 678, 600, 316), 420, 90)
    gift(s, raw)

def calendar(s):
    """Blank page (the embossed squares are smoothed away) plus the gold sprig as its own layer on top of the date."""
    c = cut(s, 715, 15, 375, 312); hs = cv2.cvtColor(c[..., :3], cv2.COLOR_RGB2HSV); H, W = c.shape[:2]; yy, xx = np.mgrid[:H, :W]
    leaf = (hs[..., 1] > 118).astype('uint8') * (poly(c.shape, [(84, 170), (96, 170), (112, 192), (124, 226), (138, 218), (165, 240), (200, 266), (196, 278), (100, 284)]) > .5)
    leaf = cv2.morphologyEx(cv2.morphologyEx(leaf.astype('uint8'), cv2.MORPH_OPEN, np.ones((4, 4))), cv2.MORPH_CLOSE, np.ones((5, 5)))
    page = poly(c.shape, [(110, 120), (311, 113), (333, 235), (133, 243)]); near = cv2.dilate(leaf, np.ones((3, 3)))
    ring = (cv2.dilate((page > .5).astype('uint8'), np.ones((5, 5))) > 0) & (page < .5) & (cv2.dilate(leaf, np.ones((25, 25))) == 0) & (hs[..., 1] < 60)
    A = lambda x, y: np.stack([np.ones_like(x), x, y], -1).astype(float)
    fit = np.linalg.lstsq(A(xx[ring], yy[ring]), c[ring][:, :3].astype(float), rcond=None)[0]
    blank = np.clip(A(xx, yy) @ fit + np.random.default_rng(1).normal(0, 1.2, (H, W, 1)), 0, 255)
    m = (cv2.GaussianBlur(page, (0, 0), 1.2) * (1 - cv2.GaussianBlur(near.astype(float), (0, 0), .6)))[..., None]
    b = c.copy(); b[..., :3] = c[..., :3] * (1 - m) + blank * m; save('calendar', b, q=90)
    save('cal-sprig', mul(c, cv2.GaussianBlur(leaf.astype(float), (0, 0), .6)), q=90)

def gift(s, raw):
    H, W = s.shape[:2]; yy, xx = np.mgrid[:H, :W]
    edge = np.interp(np.arange(W), [657, 785, 848.5, 895, 995], [813, 847, 863, 848, 809])
    box = (xx > 650) & (xx < 1003) & (yy > 662); hsv = cv2.cvtColor(s[..., :3], cv2.COLOR_RGB2HSV)
    base = s.copy(); src = 874 + (yy % 12); tails = box & (yy >= edge[None]) & (yy < 874)
    base[tails] = np.where((np.abs(xx - 848) > 60)[..., None], s[src, xx], s)[tails]
    base[..., 3] = np.where(box & (yy >= edge[None]), base[..., 3], 0)
    x0, y0, x1, y1 = 652, 664, 1002, 1008
    save('gift-base', base[y0:y1, x0:x1], q=90)
    hexa = poly(s.shape, [(657, 760), (740, 738), (822, 714), (850, 714), (992, 754), (996, 808), (895, 847), (848, 862), (785, 846), (657, 813)])
    Z = lambda pts: [(650 + (x - 560) / 2, 660 + y / 2) for x, y in pts]
    bow = np.maximum.reduce([poly(s.shape, Z(q)) for q in (
        [(900, 130), (860, 95), (795, 32), (760, 24), (740, 32), (690, 90), (680, 125), (695, 165), (740, 192), (840, 190), (900, 185)],
        [(900, 185), (840, 190), (745, 208), (700, 250), (638, 376), (715, 345), (762, 419), (800, 335), (825, 260), (905, 208)],
        [(965, 135), (1000, 90), (1040, 30), (1070, 20), (1100, 28), (1165, 90), (1173, 125), (1150, 165), (1100, 192), (1010, 192), (965, 178)],
        [(955, 205), (1010, 240), (1050, 290), (1085, 399), (1130, 328), (1192, 369), (1160, 270), (1105, 208), (1010, 190), (965, 178)],
        [(886, 130), (900, 122), (962, 122), (973, 135), (973, 180), (965, 203), (930, 208), (900, 203), (888, 180)])])
    bow = cv2.dilate(bow, np.ones((3, 3))) * ((s[..., 0].astype(int) > s[..., 2] + 4) | (s[..., :3].min(-1) > 150))
    gold = cv2.dilate(((hsv[..., 0] < 40) & (hsv[..., 1] > 50) & (hsv[..., 2] > 60) & box).astype('uint8'), np.ones((9, 9))) > 0
    ok = (~gold & (hexa > .5)).astype(float); rgb = s[..., :3].astype(float)
    navy = cv2.GaussianBlur(rgb * ok[..., None], (0, 0), 14) / (cv2.GaussianBlur(ok, (0, 0), 14)[..., None] + 1e-6)
    lid = s.copy(); lid[..., :3] = np.where((gold & (yy < edge[None] - 4))[..., None], np.clip(navy + np.random.default_rng(2).normal(0, 3, (H, W, 1)), 0, 255), s[..., :3]); lid[..., 3] = (255 * hexa).astype('uint8')
    save('gift-lid', lid[y0:y1, x0:x1], q=90)
    bw = mul(s, cv2.GaussianBlur(bow.astype(float), (0, 0), .6))
    save('gift-bow-l', mul(bw, (xx < 838).astype(float))[y0:y1, x0:x1], q=90); save('gift-bow-r', mul(bw, (xx >= 838).astype(float))[y0:y1, x0:x1], q=90)
    # open box with the cap taken out, so it can rise on its own
    o = hard(raw, 14)
    m = poly(s.shape, [(1088, 783), (1225, 744), (1290, 762), (1312, 768), (1370, 806), (1360, 812), (1335, 818), (1354, 906), (1300, 910), (1300, 862), (1290, 858), (1215, 861), (1142, 861), (1138, 846), (1150, 838), (1158, 812)])
    m = cv2.dilate(m, np.ones((7, 7))); rimy = np.interp(np.arange(W), [1135, 1235, 1297, 1395], [877, 860, 852, 838])
    m[(xx <= 1298) & (yy > rimy[None] - 2)] = 0
    front = (m > .02) & (yy > rimy[None] - 5); inner = (m > .02) & ~front
    f = o.copy(); ys, xs = np.where(front); sx = 1355 + (xs - 1298) % 34; f[ys, xs] = o[(ys - (sx - xs) * .15).astype(int), sx]
    rgb = o[..., :3].astype(float); ok = ((o[..., 3] > 200) & ~(m > .02) & (yy < rimy[None] - 4) & (yy > 700) & (xx > 1060) & (xx < 1390) & (rgb[..., 0] > 90)).astype(float)
    num = cv2.GaussianBlur(rgb * ok[..., None], (0, 0), 22); den = cv2.GaussianBlur(ok, (0, 0), 22)[..., None] + 1e-6
    glow = num / den; lit = np.exp(-(((xx - 1230) / 90.) ** 2 + ((yy - 815) / 40.) ** 2))[..., None]; glow = glow * (1 - .75 * lit) + np.array([255, 226, 150]) * .75 * lit
    mm = cv2.GaussianBlur(inner.astype(float), (0, 0), 2)[..., None]; f[..., :3] = np.where(front[..., None], f[..., :3], f[..., :3] * (1 - mm) + glow * mm).astype('uint8')
    f[..., 3] = np.where(m > .02, 255, f[..., 3])
    save('gift-open', trim(cut(f, 1008, 612, 400, 402)), q=90)

def extras():
    c = np.array(Image.open(OUT / 'cap5.webp').convert('RGBA')); l = c[..., :3].astype(float) @ [.3, .59, .11] / 255
    sat = c[..., :3].max(-1).astype(int) - c[..., :3].min(-1); v = np.clip(l * 3.1 + .28, 0, 1)
    stops = np.array([[96, 58, 14], [176, 120, 40], [226, 176, 86], [255, 240, 196]]); g = np.stack([np.interp(v, [0, .35, .65, 1], stops[:, i]) for i in range(3)], -1)
    c[..., :3] = np.where((sat < 60)[..., None], g, c[..., :3]).astype('uint8'); save('cap-gold', c, q=92)
    W, H = 420, 900; x = np.linspace(0, 1, W)[None]; y = np.linspace(0, 1, H)[:, None]
    ph = x * 7.5 * 2 * np.pi + .9 * np.sin(y * 2.2 + x * 4) + .5 * np.sin(x * 19); f = .5 + .5 * np.sin(ph); f = f ** 1.3 * .8 + .2 * (.5 + .5 * np.sin(ph * 2.3 + 1)); f *= 1 - .22 * y
    st = np.array([[92, 58, 18], [158, 110, 42], [214, 170, 92], [250, 228, 170]]); k = np.stack([np.interp(f, [0, .35, .7, 1], st[:, i]) for i in range(3)], -1)
    save('curtain', np.clip(k + np.random.default_rng(3).normal(0, 2, (H, W, 1)), 0, 255).astype('uint8'), q=82)

def backdrops():
    for n, f in dict(hero='Gilded Archway Graduation Ceremony', paper='Elegant Gold Laurel Certificate Background', hall='Golden-Hour Monumental Conference Hall').items():
        save(n, load(f)[..., :3], q=84)
    s = load('Golden Academic Clock and Graduation Keepsakes')[..., :3]
    s = clean_face(s, (560.7, 285), 88, [[(469, 220), (475, 217), (500, 226), (560, 270), (550, 290), (484, 236)], [(565, 270), (620, 214), (661, 196), (665, 202), (634, 229), (622, 240), (575, 295)]], 92)
    save('time-top', s[:600]); save('time-mid', s[600:820]); save('time-bot', s[820:])

def job(name):
    sizes.clear(); globals()[name](); return dict(sizes)

if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as pool:  # one sheet per worker
        done = {k: v for part in pool.map(job, ['caps', 'stickers', 'logo', 'scroll', 'desk', 'guestbook', 'podium', 'gateway', 'icons', 'backdrops']) for k, v in part.items()}
    extras(); done.update(sizes)  # needs a finished cap
    (pathlib.Path('src') / 'art-sizes.json').write_text(json.dumps(dict(sorted(done.items())), indent=1))
    print(len(done), sum(p.stat().st_size for p in OUT.glob('*.webp')) // 1024, 'KB')

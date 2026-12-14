"""Split pizza-cut.webp (from cutout.py) into stacked layers for the exploded view.
Usage: python3 -I layers.py <photos dir>   writes pizza-l1..l4.webp there (needs numpy + scipy)
l1 dough (crust + bare base), l2 mozzarella, l3 rocket + parmesan, l4 cherry tomatoes."""
import os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
D = sys.argv[1]
im = np.asarray(Image.open(os.path.join(D, 'pizza-cut.webp')).convert('RGBA')).astype(float) / 255
rgb, A = im[..., :3], im[..., 3]
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
H, W = A.shape
yy, xx = np.indices(A.shape); cy, cx = nd.center_of_mass(A > .5)
R = np.sqrt((A > .5).sum() / np.pi); rad = np.hypot(yy - cy, xx - cx) / R
inner = rad < .97
tom = ((r > .55) & (g < .42) & (b < .4) & (r - g > .3)) | ((r > .75) & (g > .45) & (g < .66) & (b < .22) & (rad < .7))  # red and yellow cherry tomatoes
tom = nd.binary_opening(tom, iterations=2); tom = nd.binary_fill_holes(nd.binary_closing(tom, iterations=3))
lab, n = nd.label(tom); sizes = nd.sum(tom, lab, range(1, n + 1)); tom = np.isin(lab, 1 + np.where(sizes > 600)[0])
tom = nd.binary_dilation(tom, iterations=2)
green = (g > r + .02) & (g > b + .08) & inner
parm = (rgb.min(2) > .72) & (rad < .86)
top = (green | parm) & ~tom
top = nd.binary_closing(top, iterations=1)
lab, n = nd.label(top); sizes = nd.sum(top, lab, range(1, n + 1)); top = np.isin(lab, 1 + np.where(sizes > 40)[0])
def save(rgbx, alpha, name):
    out = np.dstack([rgbx, alpha]); Image.fromarray((np.clip(out, 0, 1) * 255).astype('uint8'), 'RGBA').save(os.path.join(D, name), 'WEBP', quality=82, method=6)
soft = lambda m, s=1.2: np.clip(nd.gaussian_filter(m.astype(float), s), 0, 1)
rng = np.random.default_rng(7)
def fbm(scales):
    n = sum(nd.gaussian_filter(rng.normal(0, 1, A.shape), sc) * sc ** .5 for sc in scales)
    return (n - n.mean()) / n.std()
hexc = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
# The photo shows little bare base or cheese (the rocket covers it), so these two layers are rebuilt by
# quilting real patches of the photo's own exposed cheese and inner crust over the whole disc.
def quilt(src, P=34, seed=1):
    q = np.random.default_rng(seed)
    cov = nd.uniform_filter(src.astype(float), P); cov[:P, :] = cov[-P:, :] = cov[:, :P] = cov[:, -P:] = 0
    ok = cov > .9; ys, xs = np.nonzero(ok)
    assert len(ys) > 50, ('too few source patches', len(ys))
    canvas = np.zeros_like(rgb) + (rgb * src[..., None]).sum((0, 1)) / src.sum()
    yy2, xx2 = np.indices((P, P)); feather = np.exp(-((yy2 - P / 2 + .5) ** 2 + (xx2 - P / 2 + .5) ** 2) / (2 * (P / 3.2) ** 2))[..., None]
    step = int(P * .45); pts = [(y, x) for y in range(-P // 2, H, step) for x in range(-P // 2, W, step)]; q.shuffle(pts)
    for (y, x) in pts:
        y += q.integers(-step // 2, step // 2 + 1); x += q.integers(-step // 2, step // 2 + 1)
        k = q.integers(len(ys)); sy, sx = ys[k] - P // 2, xs[k] - P // 2
        patch = np.rot90(rgb[sy:sy + P, sx:sx + P] * np.where(src[sy:sy + P, sx:sx + P, None], 1, 0) + canvas[0, 0] * np.where(src[sy:sy + P, sx:sx + P, None], 0, 1), q.integers(4))
        if q.random() < .5: patch = patch[:, ::-1]
        y0, x0 = max(y, 0), max(x, 0); y1, x1 = min(y + P, H), min(x + P, W)
        if y1 <= y0 or x1 <= x0: continue
        pa = patch[y0 - y:y1 - y, x0 - x:x1 - x]; fa = feather[y0 - y:y1 - y, x0 - x:x1 - x]
        canvas[y0:y1, x0:x1] = canvas[y0:y1, x0:x1] * (1 - fa) + pa * fa
    return canvas
hole = nd.binary_dilation(top | tom, iterations=3)
cheese_src = ~hole & (rad < .8) & (r > .72) & (g > .6) & (b < .62) & (rgb.min(2) < .7)
dough_src = (rad > .8) & (rad < .93) & (r > .74) & (g > .52) & (b < .5) & ~hole
print('cheese src px', int(cheese_src.sum()), 'dough src px', int(dough_src.sum()))
def detail(img, k, s=10):  # keep the photo's fine grain, drop its blotchy colour
    lo = np.stack([nd.gaussian_filter(img[..., c], s) for c in range(3)], -1)
    hi = img - lo; g = hi.mean(2, keepdims=True)
    return np.stack([nd.gaussian_filter((g * k)[..., 0], .6)] * 3, -1)
mott = lambda sc, k: fbm(sc)[..., None] * k
cheese = hexc('#f6e5bd') + mott((14, 40), .025) + detail(quilt(cheese_src, 16, 3), .55)
cheese -= soft(fbm((10, 22)) > 1.7, 5)[..., None] * (hexc('#f6e5bd') - hexc('#d9a95c')) * .55   # light browning
cheese *= (1 - .1 * np.clip(rad, 0, 1)[..., None] ** 3)
dough = hexc('#ebc184') + mott((12, 36, 80), .03) + detail(quilt(dough_src, 22, 5), .5)
dough += (1 - np.clip(rad / .82, 0, 1))[..., None] * .04   # a little lighter towards the middle
t = np.maximum(soft(rad < .82, 10), soft(nd.binary_dilation(top | tom, iterations=4), 3))[..., None]
l1 = rgb * (1 - t) + dough * t
save(l1, A, 'pizza-l1.webp')
edge = rad + fbm((30, 70)) * .02
save(cheese, soft(edge < .79, 2.5) * A, 'pizza-l2.webp')
# toppings as separate pieces (rocket in 7 clumps by angle, each tomato on its own) so they can move on their own
def piece(mask, name, layer, alpha_soft):
    a = soft(mask, alpha_soft) * A; ys, xs = np.nonzero(a > .02)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    save(rgb[y0:y1, x0:x1], a[y0:y1, x0:x1], name)
    cy_, cx_ = nd.center_of_mass(mask)
    box = ','.join(f'{v:.2f}' for v in (x0 / W * 100, y0 / H * 100, (x1 - x0) / W * 100, (y1 - y0) / H * 100, cx_ / W * 100, cy_ / H * 100))
    return f'<img class="pc" data-layer="{layer}" data-box="{box}" src="{{{{IMG:{name}}}}}" alt="">'
# clumps: nearest of 7 seeds around the pizza, with noisy distances so the borders wander like torn leaves
g7 = np.random.default_rng(11); html = []
seeds = [(cy + R * .5 * np.sin(t) * g7.uniform(.6, 1.1), cx + R * .5 * np.cos(t) * g7.uniform(.6, 1.1)) for t in (np.arange(6) * np.pi / 3 + g7.uniform(-.3, .3, 6))] + [(cy, cx)]
dist = np.stack([np.hypot(yy - sy, xx - sx) for sy, sx in seeds]) + fbm((18, 40))[None] * R * .09
owner = dist.argmin(0)
for k in range(len(seeds)):
    m = top & (owner == k)
    if m.sum() > 500: html.append(piece(m, f'pizza-r{k}.webp', 2, .7))
tl, tn = nd.label(tom)
for k in range(1, tn + 1):
    html.append(piece(tl == k, f'pizza-t{k}.webp', 3, .8))
open(os.path.join(D, 'pizza-pieces.html'), 'w').write('\n'.join(html))
print(len(html), 'pieces')
print('R', round(R), 'tomato px', int(tom.sum()), 'topping px', int(top.sum()))

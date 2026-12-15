"""Split the restaurant's own pizza photo into photo-textured 3D layers for the WebGL exploded view.
Usage: python3 -I photo3d.py <photos dir>   (needs numpy, scipy, Pillow, opencv-python-headless)
Writes p3-*.webp into the photos dir and p3d.html (the <img> list that build.py inlines at {{P3D}}).
Every visible pixel is the photo's own; only what the toppings hide (cheese under the rocket, dough under
the cheese, the back of the tomatoes) is filled from the photo's own exposed cheese, crust and tomato skin."""
import os, sys
import numpy as np, cv2
from PIL import Image
from scipy import ndimage as nd

D = sys.argv[1]
N = 1024
# ---------- cut the pizza out of the full-resolution photo (same mask as cutout.py) ----------
src = Image.open(os.path.join(D, '2022_11_Cover-2-klein.jpg')).convert('RGB').crop((690, 110, 1830, 1250))
a = np.asarray(src).astype(float) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]
food = nd.binary_opening(((r - b) > .10) | ((g - b) > .10) | (a.max(2) < .32), iterations=3)
lab, n = nd.label(food)
big = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1)
big = nd.binary_fill_holes(nd.binary_closing(big, iterations=12))
big = nd.binary_opening(big, structure=np.ones((3, 3)), iterations=10)
yy, xx = np.indices(big.shape); cy, cx = nd.center_of_mass(big)
big &= np.hypot(yy - cy, xx - cx) < np.sqrt(big.sum() / np.pi)
edge = big & ~nd.binary_erosion(big, iterations=30)
big &= ~(edge & ~food)
big = nd.binary_erosion(nd.binary_opening(big, iterations=4), iterations=3)
ys, xs = np.nonzero(big); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
side = max(y1 - y0, x1 - x0) + 8; oy, ox = (y0 + y1 - side) // 2, (x0 + x1 - side) // 2
pad = lambda arr: np.pad(arr, ((side, side), (side, side)) + ((0, 0),) * (arr.ndim - 2), mode='edge')[oy + side:oy + 2 * side, ox + side:ox + 2 * side]
rgb = cv2.resize(pad(a).astype(np.float32), (N, N), interpolation=cv2.INTER_AREA).astype(float)
A = cv2.GaussianBlur(cv2.resize(pad(big.astype(np.float32)), (N, N), interpolation=cv2.INTER_AREA), (0, 0), 1.6).astype(float)
inside = A > .5
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
yy, xx = np.indices((N, N)); cy, cx = nd.center_of_mass(inside)
R = np.sqrt(inside.sum() / np.pi); rad = np.hypot(yy - cy, xx - cx) / R; ang = np.arctan2(yy - cy, xx - cx)
lum = rgb @ [.3, .59, .11]

# ---------- what is what ----------
tom = ((r > .55) & (g < .42) & (b < .4) & (r - g > .3)) | ((r > .75) & (g > .45) & (g < .66) & (b < .22) & (rad < .7))
tom = nd.binary_fill_holes(nd.binary_closing(nd.binary_opening(tom, iterations=2), iterations=3))
tl, tn = nd.label(tom); sizes = nd.sum(tom, tl, range(1, tn + 1)); tom = np.isin(tl, 1 + np.where(sizes > 600)[0])
green = (g > r + .02) & (g > b + .08) & (rad < .97)
parm = (rgb.min(2) > .72) & (rad < .86) & ~tom
top = green | parm | tom
# the crust's inner edge, angle by angle: walk in from the rim until the pale cheese or a topping starts
pale = nd.binary_opening((g > r * .76) & (r > .78) & (b < .66) & (rad < .95) & ~top, iterations=1)   # golden cheese, not orange crust
bins = 360; rin = np.full(bins, .82)
for k in range(bins):
    t = -np.pi + 2 * np.pi * (k + .5) / bins
    for s in np.arange(.98, .6, -.004):
        y, x = int(cy + np.sin(t) * s * R), int(cx + np.cos(t) * s * R)
        if pale[y - 1:y + 2, x - 1:x + 2].mean() > .6 or top[y - 1:y + 2, x - 1:x + 2].mean() > .6: rin[k] = s; break
rin = nd.median_filter(rin, 9, mode='wrap'); rin = nd.gaussian_filter1d(rin, 3, mode='wrap')
rin_px = rin[((ang + np.pi) / (2 * np.pi) * bins).astype(int) % bins]
cheese_zone = rad < rin_px
print('crust inner edge: radius', round(rin.min(), 2), '-', round(rin.max(), 2))

def save(name, rgbx, alpha=None, q=88):
    arr = np.clip(rgbx, 0, 1)
    img = Image.fromarray((arr * 255 + .5).astype('uint8'), 'L' if arr.ndim == 2 else 'RGB')
    if alpha is not None: img.putalpha(Image.fromarray((np.clip(alpha, 0, 1) * 255 + .5).astype('uint8')))
    img.save(os.path.join(D, name), 'WEBP', quality=q, method=6)

def synth(src_mask, hole, P, seed):
    """Fill `hole` with real patches of the photo taken where `src_mask` is true, then match the local colour
    so the fill continues the photo smoothly. Patches are feathered, rotated and mirrored so none repeats visibly."""
    q = np.random.default_rng(seed)
    cov = nd.uniform_filter(src_mask.astype(float), P); cov[:P] = cov[-P:] = 0; cov[:, :P] = cov[:, -P:] = 0
    sy, sx = np.nonzero(cov > .97); assert len(sy) > 30, ('too few source patches', len(sy))
    acc = np.zeros((N, N, 3)); wsum = np.full((N, N, 1), 1e-6)
    yy2, xx2 = np.indices((P, P)); fe = (np.sin(np.pi * (yy2 + .5) / P) * np.sin(np.pi * (xx2 + .5) / P))[..., None] ** 2
    hy, hx = np.nonzero(nd.binary_dilation(hole, iterations=P // 2)); step = max(4, P // 3)
    cells = {(y // step, x // step) for y, x in zip(hy, hx)}
    for (cy_, cx_) in cells:
        y, x = cy_ * step + q.integers(step) - P // 2, cx_ * step + q.integers(step) - P // 2
        k = q.integers(len(sy)); p = rgb[sy[k] - P // 2:sy[k] - P // 2 + P, sx[k] - P // 2:sx[k] - P // 2 + P]
        p = np.rot90(p, q.integers(4)); p = p[:, ::-1] if q.random() < .5 else p
        ya, xa, yb, xb = max(y, 0), max(x, 0), min(y + P, N), min(x + P, N)
        if yb <= ya or xb <= xa: continue
        w = fe[ya - y:yb - y, xa - x:xb - x]
        acc[ya:yb, xa:xb] += p[ya - y:yb - y, xa - x:xb - x] * w; wsum[ya:yb, xa:xb] += w
    tex = acc / wsum
    # low frequencies: the average colour of the real source pixels nearby (normalised blur), high frequencies: the patches
    blur = lambda im, s: np.stack([nd.gaussian_filter(im[..., c], s) for c in range(3)], -1)
    m = src_mask.astype(float)[..., None]
    mean = (rgb * m).sum((0, 1)) / m.sum()
    num = blur(rgb * m, 40) + .2 * blur(rgb * m, 160) + 1e-3 * mean
    den = (nd.gaussian_filter(m[..., 0], 40) + .2 * nd.gaussian_filter(m[..., 0], 160) + 1e-3)[..., None]
    lo = num / den
    out = lo + (tex - blur(tex, 14))
    return np.where(hole[..., None], out, rgb)

hole_top = nd.binary_dilation(top, iterations=4)
# ---------- II  cheese: the exposed cheese is the photo's own, the part under the toppings is grown from it ----------
cheese_src = cheese_zone & ~hole_top & (rad < rin_px - .03) & pale
cheese_keep = nd.binary_erosion(pale & ~nd.binary_dilation(top, iterations=7), iterations=1) & (rad < rin_px - .04)
cheese_hole = cheese_zone & ~cheese_keep
cheese = synth(cheese_src, cheese_hole | (~cheese_zone & (rad < rin_px + .06)), 16, 3)
cheese_a = nd.gaussian_filter(np.clip((rin_px + .035 - rad) / .012, 0, 1), 2) * A
save('p3-cheese.webp', cheese, cheese_a)
# ---------- I  dough: the real crust, and under the cheese a pale baked base grown from the crust's lighter inner side ----------
crust_band = (rad > rin_px) & (rad < rin_px + .05) & inside & ~hole_top & (lum > .55)
dough = synth(crust_band, cheese_zone | (inside & hole_top & (rad < rin_px + .02)) | (inside & nd.binary_dilation(green | parm, iterations=3)), 16, 5)
dough = np.where(cheese_zone[..., None], dough * .78 + .22 * np.array([.97, .88, .70]), dough)
save('p3-dough.webp', dough, A)
# height: the cornicione rises from the rim to a soft peak and settles onto the base; char and blisters add relief
dist_in = nd.distance_transform_edt(inside) / R            # 0 at the rim
cw = np.maximum(1 - rin_px, .06)                            # crust width at this angle
t = np.clip(dist_in / cw, 0, 1.5)
crust = np.where(t < .45, np.sin(np.clip(t / .45, 0, 1) * np.pi / 2) ** .7, .28 + .72 * np.exp(-((t - .45) / .32) ** 2))
detail = nd.gaussian_filter(lum, 1.2) - nd.gaussian_filter(lum, 9)
h_dough = np.clip(crust * (1 + detail * .8 * (t < 1.1)), 0, 1.4) / 1.4 * A
save('p3-dough-h.webp', cv2.resize(nd.gaussian_filter(h_dough, 1.5), (256, 256), interpolation=cv2.INTER_AREA), q=95)
def normals(h, k):
    gy, gx = np.gradient(nd.gaussian_filter(h, .8) * k)
    n = np.dstack([-gx, gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
    return n * .5 + .5
save('p3-dough-n.webp', normals(h_dough + detail * .02, 60), q=90)
h_cheese = np.clip(.5 + (nd.gaussian_filter(lum, 1.5) - nd.gaussian_filter(lum, 12)) * 2.5, 0, 1) * (cheese_a > .5)
save('p3-cheese-h.webp', cv2.resize(nd.gaussian_filter(h_cheese, 2), (256, 256), interpolation=cv2.INTER_AREA), q=95)
save('p3-cheese-n.webp', normals(h_cheese, 14), q=90)
# ---------- III  rocket: the photo's leaves; little gaps under the parmesan are closed with nearby leaf colour ----------
# everything inside the cheese that is not cheese, parmesan or tomato is leaves or their shadow: it all belongs to this layer,
# so the assembled stack shows exactly the photo
foliage = cheese_zone & ~nd.binary_erosion(pale, iterations=1) & ~parm & ~tom & (nd.uniform_filter((green | parm).astype(float), 25) > .12)
rock = nd.binary_closing(green | foliage, iterations=2) | (parm & nd.binary_dilation(green, iterations=5) & (nd.uniform_filter(green.astype(float), 15) > .35))
rock &= ~tom
lab, n = nd.label(rock); sizes = nd.sum(rock, lab, range(1, n + 1)); rock = np.isin(lab, 1 + np.where(sizes > 30)[0])
fill = rock & ~(green | foliage)
rock_rgb = cv2.inpaint((np.clip(rgb, 0, 1) * 255).astype('uint8'), (fill | ~rock).astype('uint8') * 255 & nd.binary_dilation(rock, iterations=3).astype('uint8') * 255, 4, cv2.INPAINT_TELEA).astype(float) / 255
rock_rgb = np.where((green | foliage)[..., None], rgb, rock_rgb)
rock_a = nd.gaussian_filter(rock.astype(float), .7)
save('p3-rocket.webp', rock_rgb, rock_a)
heap = nd.gaussian_filter(rock.astype(float), 22); heap /= heap.max()
h_rock = np.clip(heap * .8 + (nd.gaussian_filter(lum, 1) - nd.gaussian_filter(lum, 6)) * 1.2 * rock + .1, 0, 1)
save('p3-rocket-h.webp', cv2.resize(nd.gaussian_filter(h_rock, 3), (128, 128), interpolation=cv2.INTER_AREA), q=95)
save('p3-rocket-n.webp', normals(h_rock * rock, 10), q=85)
# ---------- IV  parmesan: the photo's own shavings ----------
pm = nd.binary_opening(parm, iterations=1) & ~tom
lab, n = nd.label(pm); sizes = nd.sum(pm, lab, range(1, n + 1)); pm = np.isin(lab, 1 + np.where(sizes > 12)[0])
save('p3-parm.webp', rgb, nd.gaussian_filter(pm.astype(float), .6))
save('p3-parm-h.webp', cv2.resize(nd.gaussian_filter(np.clip(heap * .8 + .1, 0, 1), 3), (128, 128), interpolation=cv2.INTER_AREA), q=95)
# ---------- V  cherry tomatoes: each one cut from the photo; skin a leaf hid is grown from the tomato's own skin ----------
html = []
for name, mask, extra in [('dough', A, ''), ('cheese', cheese_a, ''), ('rocket', rock_a, ''), ('parm', pm, '')]:
    html.append(f'<img data-k="{name}" src="{{{{IMG:p3-{name}.webp}}}}" alt="">')
for k in ('cheese-n',):   # the cheese normal map also goes to the page (relief when opened); the others feed the Blender build only
    html.append(f'<img data-k="{k}" src="{{{{IMG:p3-{k}.webp}}}}" alt="">')
tl, tn = nd.label(tom); i = 0
for k in range(1, tn + 1):
    m = tl == k; area = m.sum()
    ty, tx = nd.center_of_mass(m); rr = np.sqrt(area / np.pi) * 1.06
    ys_, xs_ = np.nonzero(m); rr = max(rr, (ys_.max() - ys_.min()) / 2, (xs_.max() - xs_.min()) / 2)
    y0_, x0_ = int(ty - rr) - 2, int(tx - rr) - 2; s_ = int(2 * rr) + 4
    crop = rgb[y0_:y0_ + s_, x0_:x0_ + s_]; mm = m[y0_:y0_ + s_, x0_:x0_ + s_]
    disc = np.hypot(*(np.indices(mm.shape) - (s_ - 1) / 2)) <= rr
    hole = disc & ~mm
    c8 = cv2.inpaint((np.clip(crop, 0, 1) * 255).astype('uint8'), (hole | ~disc).astype('uint8') * 255, 5, cv2.INPAINT_TELEA)
    i += 1; nm = f'p3-tom{i}.webp'
    save(nm, np.where(mm[..., None], crop, c8.astype(float) / 255), nd.gaussian_filter(disc.astype(float), .6), q=90)
    html.append(f'<img data-k="tom" data-x="{(tx / N * 2 - 1):.4f}" data-z="{(ty / N * 2 - 1):.4f}" data-r="{rr / N * 2:.4f}" '
                f'data-h="{heap[int(ty), int(tx)]:.3f}" src="{{{{IMG:{nm}}}}}" alt="">')
open(os.path.join(D, 'p3d.html'), 'w').write('\n'.join(html))
print(i, 'tomatoes;', 'cheese src px', int(cheese_src.sum()), 'crust src px', int(crust_band.sum()))

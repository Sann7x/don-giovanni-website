"""Cut the pizza out of the flat-lay photo (2022/11/Cover-2-klein.jpg) for the exploded view.
Usage: python3 -I cutout.py <photos dir> <out.webp>   (needs numpy + scipy)"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
src = Image.open(os.path.join(sys.argv[1], '2022_11_Cover-2-klein.jpg')).convert('RGB').crop((690, 110, 1830, 1250))
a = np.asarray(src).astype(float) / 255
r, g, b = a[..., 0], a[..., 1], a[..., 2]
food = ((r - b) > 0.10) | ((g - b) > 0.10) | (a.max(2) < 0.32)      # crust, rocket and tomato are warm or green; marble, plate and shadows are grey-blue
food = nd.binary_opening(food, iterations=3)
lab, n = nd.label(food)
big = lab == (np.argmax(np.bincount(lab.ravel())[1:]) + 1)   # the pizza is the largest blob
big = nd.binary_fill_holes(nd.binary_closing(big, iterations=12))
big = nd.binary_opening(big, structure=np.ones((3, 3)), iterations=10)  # drop stray rocket leaves
yy, xx = np.indices(big.shape); cy, cx = nd.center_of_mass(big)
big &= np.hypot(yy - cy, xx - cx) < np.sqrt(big.sum() / np.pi) * 1.0   # trim the plate rim that touches the crust
edge = big & ~nd.binary_erosion(big, iterations=30)
big &= ~(edge & ~food)                          # grey plate bits that closing pulled in along the rim
big = nd.binary_opening(big, iterations=4)
big = nd.binary_erosion(big, iterations=3)
alpha = Image.fromarray((big * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.2))
out = src.copy(); out.putalpha(alpha)
out = out.crop(out.getbbox())
side = max(out.size); sq = Image.new('RGBA', (side, side)); sq.paste(out, ((side - out.width) // 2, (side - out.height) // 2))
sq.thumbnail((1000, 1000), Image.LANCZOS)
sq.save(sys.argv[2], 'WEBP', quality=80, method=6)
print(sq.size, os.path.getsize(sys.argv[2]))

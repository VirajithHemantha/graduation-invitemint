"""Builds the sample portrait and the two generated backdrops (opening hall, sunset). Real photos simply replace static/photos/graduate.webp."""
import pathlib
from PIL import Image
G, A, P = pathlib.Path('public/graduation/generated'), pathlib.Path('static/art'), pathlib.Path('static/photos')
P.mkdir(parents=True, exist_ok=True)
for n in ('library', 'sunset'): Image.open(G / f'{n}.jpg').convert('RGB').resize((1000, 1778), Image.LANCZOS).save(A / f'{n}.webp', quality=80, method=4)
Image.open(G / 'portrait.jpg').convert('RGB').crop((0, 33, 1080, 1113)).resize((800, 800), Image.LANCZOS).save(P / 'graduate.webp', quality=86, method=4)

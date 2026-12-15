"""Web versions of what the other tools make. Needs Pillow.

  python3 tools/export_web.py labels   # assets/labels/<id>.png -> public/labels/<id>.webp (1024 wide)
  python3 tools/export_web.py frames   # assets/renders/frames/<id>/NN.png -> public/img/travel/<id>/NN.webp (500x700)

The labels are the only thing the 3D stage downloads for a bottle, so their size is the 3D's loading time.
The frames are fetched only by browsers without WebGL2.
"""
import glob
import os
import sys
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LABEL_W, LABEL_Q = 1024, 74
FRAME_SIZE, FRAME_Q = (500, 700), 52


def labels():
    out = os.path.join(ROOT, 'public', 'labels')
    os.makedirs(out, exist_ok=True)
    for src in sorted(glob.glob(os.path.join(ROOT, 'assets', 'labels', '*.png'))):
        im = Image.open(src).convert('RGB')
        dst = os.path.join(out, os.path.basename(src)[:-4] + '.webp')
        im.resize((LABEL_W, round(im.height * LABEL_W / im.width)), Image.LANCZOS).save(dst, quality=LABEL_Q, method=6)
        print(os.path.relpath(dst, ROOT), os.path.getsize(dst) // 1024, 'KB')


def frames():
    jobs = []
    for src in sorted(glob.glob(os.path.join(ROOT, 'assets', 'renders', 'frames', '*', '*.png'))):
        pid = os.path.basename(os.path.dirname(src))
        out = os.path.join(ROOT, 'public', 'img', 'travel', pid)
        os.makedirs(out, exist_ok=True)
        jobs.append((src, os.path.join(out, os.path.basename(src)[:-4] + '.webp')))

    def convert(job):
        Image.open(job[0]).resize(FRAME_SIZE, Image.LANCZOS).save(job[1], quality=FRAME_Q, method=5)
        return os.path.getsize(job[1])

    with ThreadPoolExecutor(8) as pool:
        sizes = list(pool.map(convert, jobs))
    print(len(sizes), 'frames,', sum(sizes) // 1024, 'KB')


if __name__ == '__main__':
    what = sys.argv[1:] or ['labels', 'frames']
    if 'labels' in what:
        labels()
    if 'frames' in what:
        frames()

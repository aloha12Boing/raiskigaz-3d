#!/usr/bin/env python3
"""Draws the wrap labels used by the Blender models (tools/build_cylinders.py).

Colourways follow the real products; the artwork and wordmarks are our own drawing, not the
manufacturers' label art. Run:  python3 tools/make_labels.py
"""
import json, math, os, random, struct, zlib
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONT_SRC = os.path.join(ROOT, 'node_modules', '@fontsource')
FONT_DIR = os.path.join(ROOT, 'tools', 'fonts')
OUT = os.path.join(ROOT, 'assets', 'labels')
SS = 2            # supersample
W = 2048          # final width = full circumference


def woff_to_ttf(src, dst):
    d = open(src, 'rb').read()
    _sig, flavor, _len, n = struct.unpack('>4sIIH', d[:14])
    tables = []
    for i in range(n):
        tag, off, comp, orig, chk = struct.unpack('>4sIIII', d[44 + i * 20:64 + i * 20])
        raw = d[off:off + comp]
        if comp < orig:
            raw = zlib.decompress(raw)
        tables.append((tag, raw, chk))
    tables.sort(key=lambda t: t[0])
    es = int(math.log2(n)); sr = (2 ** es) * 16
    head = struct.pack('>IHHHH', flavor, n, sr, es, n * 16 - sr)
    offset = 12 + 16 * n; recs = b''; data = b''
    for tag, raw, chk in tables:
        recs += struct.pack('>4sIII', tag, chk, offset, len(raw))
        pad = (4 - len(raw) % 4) % 4
        data += raw + b'\0' * pad; offset += len(raw) + pad
    open(dst, 'wb').write(head + recs + data)


def font(family, subset, weight, size):
    name = f'{family}-{subset}-{weight}-normal'
    ttf = os.path.join(FONT_DIR, name + '.ttf')
    if not os.path.exists(ttf):
        os.makedirs(FONT_DIR, exist_ok=True)
        woff_to_ttf(os.path.join(FONT_SRC, family, 'files', name + '.woff'), ttf)
    return ImageFont.truetype(ttf, size)


def fit(family, subset, weight, text, target, tracking=0.0):
    """Largest font whose run of `text` is `target` px long."""
    probe = font(family, subset, weight, 200)
    per = probe.getlength(text) / 200 + tracking * len(text)
    return font(family, subset, weight, int(target / per))


def vertical_text(img, text, fnt, fill, cx, cy, tracking=0):
    """Text reading bottom-to-top, centred on (cx, cy)."""
    widths = [fnt.getlength(ch) + tracking for ch in text]
    tw = int(sum(widths)); asc, desc = fnt.getmetrics(); th = asc + desc
    tmp = Image.new('RGBA', (tw + 40, th + 40), (0, 0, 0, 0))
    d = ImageDraw.Draw(tmp); x = 20
    for ch, w in zip(text, widths):
        d.text((x, 20), ch, font=fnt, fill=fill); x += w
    rot = tmp.rotate(90, expand=True, resample=Image.BICUBIC)
    img.alpha_composite(rot, (int(cx - rot.width / 2), int(cy - rot.height / 2)))
    return rot.width, rot.height


def centred(d, text, fnt, fill, cx, y):
    w = fnt.getlength(text)
    d.text((cx - w / 2, y), text, font=fnt, fill=fill)


def leaf(d, cx, cy, length, width, angle, fill, rib):
    pts_a, pts_b = [], []
    ca, sa = math.cos(angle), math.sin(angle)
    for i in range(21):
        t = i / 20
        half = width * math.sin(math.pi * t) ** 0.8 * (1 - 0.35 * t)
        x = (t - 0.5) * length
        pts_a.append((cx + x * ca - half * sa, cy + x * sa + half * ca))
        pts_b.append((cx + x * ca + half * sa, cy + x * sa - half * ca))
    d.polygon(pts_a + pts_b[::-1], fill=fill)
    d.line([pts_a[0], pts_a[-1]], fill=rib, width=max(2, int(width * 0.06)))


def frond(d, cx, cy, size, angle, fill, rib, rng):
    for k in range(-4, 5):
        a = angle + k * 0.24
        l = size * (1 - abs(k) * 0.07)
        leaf(d, cx + math.cos(a) * l * 0.5, cy + math.sin(a) * l * 0.5, l, size * 0.07, a, fill, rib)


def exotic(w, h, name, size, rng):
    img = Image.new('RGBA', (w, h), (9, 9, 14, 255))
    d = ImageDraw.Draw(img)
    palette = [((24, 122, 70), (12, 70, 40)), ((38, 168, 98), (16, 92, 52)), ((28, 58, 160), (14, 30, 96)),
               ((84, 44, 150), (44, 22, 88)), ((236, 150, 28), (150, 84, 10)), ((240, 196, 44), (160, 120, 16)),
               ((208, 52, 88), (120, 22, 46)), ((18, 150, 150), (8, 84, 88))]
    for _ in range(int(64 * w / h)):
        fill, rib = rng.choice(palette)
        x, y = rng.uniform(0, w), rng.uniform(-0.05 * h, 1.05 * h)
        s = rng.uniform(0.16, 0.34) * h
        if rng.random() < 0.38:
            for dx in (-w, 0, w):
                frond(d, x + dx, y, s * 0.75, rng.uniform(0, 6.28), fill, rib, rng)
        else:
            a = rng.uniform(0, 6.28); wd = s * rng.uniform(0.16, 0.3)
            for dx in (-w, 0, w):
                leaf(d, x + dx, y, s, wd, a, fill, rib)
    # dark bands so the wordmark reads, front (centre) and back (seam)
    band = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    bd = ImageDraw.Draw(band)
    for cx in (w * 0.5, 0, w):
        bd.rectangle([cx - w * 0.085, 0, cx + w * 0.085, h], fill=(6, 6, 10, 235))
    band = band.filter(ImageFilter.GaussianBlur(w * 0.012))
    img.alpha_composite(band)
    gold = (236, 188, 62, 255)
    fn = fit('prata', 'latin', 400, name, h * 0.74)
    for cx in (w * 0.5, 0, w):
        vertical_text(img, name, fn, gold, cx, h * 0.49)
    d = ImageDraw.Draw(img)
    small = font('onest', 'latin', 600, int(h * 0.036))
    for cx in (w * 0.5, 0, w):
        centred(d, size, small, (244, 234, 219, 255), cx, h * 0.925)
        centred(d, 'E942', small, (244, 234, 219, 255), cx, h * 0.04)
    return img


def carbon(w, h, name, size, rng):
    img = Image.new('RGBA', (w, h), (20, 20, 22, 255))
    d = ImageDraw.Draw(img)
    cell = max(8, int(w / 128))
    for j in range(0, h // cell + 1):
        for i in range(0, w // cell + 1):
            k = (i + j) % 4
            v = (30, 44, 58, 44)[k]
            x0, y0 = i * cell, j * cell
            if (i - j) % 2 == 0:
                d.polygon([(x0, y0 + cell), (x0 + cell, y0), (x0 + cell, y0 + cell)], fill=(v, v, v + 3, 255))
                d.polygon([(x0, y0), (x0 + cell, y0), (x0, y0 + cell)], fill=(v - 14, v - 14, v - 12, 255))
            else:
                d.polygon([(x0, y0), (x0 + cell, y0 + cell), (x0, y0 + cell)], fill=(v, v, v + 3, 255))
                d.polygon([(x0, y0), (x0 + cell, y0), (x0 + cell, y0 + cell)], fill=(v - 14, v - 14, v - 12, 255))
    orange = (240, 160, 32, 255); white = (244, 240, 232, 255)
    a, b = name.split(' ')
    f1 = fit('prata', 'latin', 400, a, h * 0.4)
    f2 = fit('onest', 'latin', 700, b.upper(), h * 0.33, tracking=0.08)
    for cx in (w * 0.5, 0, w):
        d.rectangle([cx - w * 0.09, 0, cx + w * 0.09, h], fill=(10, 10, 11, 255))
        d.rectangle([cx - w * 0.09, 0, cx - w * 0.087, h], fill=orange)
        d.rectangle([cx + w * 0.087, 0, cx + w * 0.09, h], fill=orange)
        vertical_text(img, a, f1, orange, cx, h * 0.69)
        vertical_text(img, b.upper(), f2, white, cx, h * 0.27, tracking=f2.size * 0.08)
    d = ImageDraw.Draw(img)
    small = font('onest', 'latin', 600, int(h * 0.036))
    for cx in (w * 0.25, w * 0.75):
        centred(d, size, small, white, cx, h * 0.9)
        centred(d, 'E942', small, orange, cx, h * 0.06)
    return img


def hyper(w, h, name, size, rng):
    img = Image.new('RGBA', (w, h), (8, 9, 10, 255))
    d = ImageDraw.Draw(img)
    cyan = (48, 196, 236, 255); lime = (214, 232, 58, 255)
    lw = max(3, int(h * 0.006))
    for _ in range(int(150 * w / h)):
        col = cyan if rng.random() < 0.62 else lime
        x, y = rng.uniform(0, w), rng.uniform(0, h); s = rng.uniform(0.03, 0.08) * h
        kind = rng.random()
        for dx in (-w, 0, w):
            if kind < 0.3:
                d.ellipse([x + dx - s / 2, y - s / 2, x + dx + s / 2, y + s / 2], outline=col, width=lw)
            elif kind < 0.6:
                pts = [(x + dx + i * s * 0.3, y + (s * 0.3 if i % 2 else -s * 0.3)) for i in range(6)]
                d.line(pts, fill=col, width=lw, joint='curve')
            elif kind < 0.8:
                d.line([(x + dx - s / 2, y), (x + dx + s / 2, y)], fill=col, width=lw)
                d.line([(x + dx, y - s / 2), (x + dx, y + s / 2)], fill=col, width=lw)
            else:
                d.arc([x + dx - s, y - s, x + dx + s, y + s], rng.uniform(0, 180), rng.uniform(200, 340), fill=col, width=lw)
    white = (248, 248, 244, 255)
    text = name.replace(' ', '').upper()
    fn = fit('onest', 'latin', 700, text, h * 0.8)
    for cx in (w * 0.5, 0, w):
        d.rectangle([cx - w * 0.07, 0, cx + w * 0.07, h], fill=(8, 9, 10, 255))
        vertical_text(img, text, fn, white, cx, h * 0.47)
    d = ImageDraw.Draw(img)
    small = font('onest', 'latin', 700, int(h * 0.04))
    for cx in (w * 0.5, 0, w):
        centred(d, size, small, lime, cx, h * 0.935)
    d.rectangle([0, h * 0.985, w, h], fill=lime)
    return img


def label_rect(spec):
    """Vertical extent of the sleeve on the body. Must match tools/build_cylinders.py."""
    r, h = spec['r'], spec['h']
    y0 = 0.36
    y1 = h - 0.5 if spec['top'] == 'cap' else h - r * 0.85 - 0.08
    return y0, y1


def main():
    specs = json.load(open(os.path.join(ROOT, 'tools', 'cylinders.json')))
    os.makedirs(OUT, exist_ok=True)
    for pid, spec in specs.items():
        if pid.startswith('_'):
            continue
        y0, y1 = label_rect(spec)
        h = round(W * (y1 - y0) / (2 * math.pi * spec['r']))
        rng = random.Random(pid)
        img = {'exotic': exotic, 'carbon': carbon, 'hyper': hyper}[spec['label']](W * SS, h * SS, spec['name'], spec['size'], rng)
        img = img.resize((W, h), Image.LANCZOS).convert('RGB')
        img.save(os.path.join(OUT, pid + '.png'))
        print(pid, img.size)


if __name__ == '__main__':
    main()

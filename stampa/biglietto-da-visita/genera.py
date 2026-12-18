"""Business card for Photocity (85x55 mm, 2.5 mm bleed, 300 dpi): writes fronte.jpg, retro.jpg, anteprima.png.

Contacts come from src/_data/sito.json. Run: python stampa/biglietto-da-visita/genera.py
"""
import json
import os
from PIL import Image, ImageDraw, ImageFont
import qrcode

D = os.path.dirname(os.path.abspath(__file__))
SITO = json.load(open(os.path.join(D, "../../src/_data/sito.json"), encoding="utf-8"))
EMAIL = SITO["email_utente"] + "@" + SITO["email_dominio"]
W, H = 1063, 709
INK, CREAM, OX, MUTED, LMUTED = "#1c1814", "#f3eee4", "#8c2b1f", "#65605a", "#99948d"
SAFE = (77, 77, 986, 632)
TRIM = (29.5, 29.5, 1033.5, 679.5)
boxes = {}

def sans(size, wght):
    f = ImageFont.truetype(os.path.join(D, "fonts/InstrumentSans.ttf"), size)
    axes = f.get_variation_axes()
    vals = [100 if a["name"] in (b"Width", "Width") else wght for a in axes]
    f.set_variation_by_axes(vals)
    return f

def serif(size, italic=False):
    return ImageFont.truetype(os.path.join(D, "fonts/InstrumentSerif-%s.ttf" % ("Italic" if italic else "Regular")), size)

def text_w(d, s, f, ls=0):
    if not ls:
        return d.textlength(s, font=f)
    return sum(d.textlength(c, font=f) for c in s) + ls * (len(s) - 1)

def draw_text(d, label, s, f, top, fill, ls=0, cx=W / 2):
    """Place text so its ink bbox top = top; centered on cx. Returns bbox."""
    w = text_w(d, s, f, ls)
    x0 = cx - w / 2
    off = f.getbbox(s, anchor="ls")  # relative to baseline
    # use baseline anchor so that ink top lands at `top`
    base = top - off[1]
    if ls:
        x = x0
        for c in s:
            d.text((x, base), c, font=f, fill=fill, anchor="ls")
            x += d.textlength(c, font=f) + ls
    else:
        d.text((x0, base), s, font=f, fill=fill, anchor="ls")
    # bbox
    l = x0 + f.getbbox(s[0], anchor="ls")[0]
    bb = (l, top, x0 + w, base + off[3])
    boxes[label] = bb
    return bb

def front():
    im = Image.new("RGB", (W, H), CREAM)
    d = ImageDraw.Draw(im)
    # Client's original 1254 px logo (black on white): darkness becomes alpha, then downsample.
    src = Image.open(os.path.join(D, "assets/logo-monogramma-originale.png")).convert("L")
    src = src.point(lambda v: 0 if v > 240 else min(255, int((240 - v) * 255 / 200)))
    S = 175
    a = src.resize((S, S), Image.LANCZOS)
    ink = Image.new("RGB", (S, S), INK)
    lx, ly = (W - S) // 2, 95
    im.paste(ink, (lx, ly), a)
    boxes["logo"] = (lx, ly, lx + S, ly + S)
    bb = draw_text(d, "name", "Aura Libris", serif(90), ly + S + 20, INK)
    ry = round(bb[3] + 22)
    d.rectangle((W // 2 - 55, ry, W // 2 + 54, ry + 1), fill=OX)
    boxes["rule"] = (W // 2 - 55, ry, W // 2 + 55, ry + 2)
    sub = draw_text(d, "tagline", "LIBRERIA ANTIQUARIA ONLINE", sans(29, 600), ry + 2 + 20, OX, ls=29 * 0.16)
    f = sans(33, 400)
    asc, desc = f.getmetrics()
    gap = round(33 * 1.35)
    # bottom: second line descender bottom (baseline+desc) at 632 - margin
    base2 = 632 - desc - 4
    base1 = base2 - gap
    for lab, s, b in (("contact1", EMAIL, base1), ("contact2", SITO["telefono_visibile"], base2)):
        w = d.textlength(s, font=f)
        d.text(((W - w) / 2, b), s, font=f, fill=INK, anchor="ls")
        bx = f.getbbox(s, anchor="ls")
        boxes[lab] = ((W - w) / 2 + bx[0], b + bx[1], (W - w) / 2 + bx[2], b + desc)
    im.save(os.path.join(D, "fronte.jpg"), quality=95, dpi=(300, 300))
    return im

def back():
    im = Image.new("RGB", (W, H), CREAM)
    d = ImageDraw.Draw(im)
    qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M, border=0, box_size=1)
    qr.add_data("https://auralibris.com/")
    qr.make(fit=True)
    m = qr.get_matrix()
    n = len(m)
    MOD = 10
    pad = 4 * MOD
    P = n * MOD + 2 * pad
    px, py = (W - P) // 2, 100
    d.rounded_rectangle((px, py, px + P - 1, py + P - 1), radius=18, fill=CREAM)
    for r, row in enumerate(m):
        for c, v in enumerate(row):
            if v:
                x, y = px + pad + c * MOD, py + pad + r * MOD
                d.rectangle((x, y, x + MOD - 1, y + MOD - 1), fill=INK)
    boxes["qr_panel"] = (px, py, px + P, py + P)
    b1 = draw_text(d, "catalogo", "Sfoglia il catalogo", serif(48, True), py + P + 34, INK)
    draw_text(d, "url", "AURALIBRIS.COM", sans(26, 600), b1[3] + 14, OX, ls=26 * 0.2)
    im.save(os.path.join(D, "retro.jpg"), quality=95, dpi=(300, 300))
    return im, n, MOD, P, (px, py)

def dashed(d, box, color, dash=10, gap=7, width=2):
    x0, y0, x1, y1 = box
    def seg(a, b, horiz, fixed):
        t = a
        while t < b:
            e = min(t + dash, b)
            d.line((t, fixed, e, fixed) if horiz else (fixed, t, fixed, e), fill=color, width=width)
            t += dash + gap
    seg(x0, x1, True, y0); seg(x0, x1, True, y1); seg(y0, y1, False, x0); seg(y0, y1, False, x1)

def preview(fi, bi):
    G, T = 40, 70
    pv = Image.new("RGB", (G * 3 + W * 2, T + H + G), "#d0d0d0")
    d = ImageDraw.Draw(pv)
    lf = sans(30, 600)
    for i, (im, lab) in enumerate(((fi, "FRONTE"), (bi, "RETRO"))):
        ox, oy = G + i * (W + G), T
        pv.paste(im, (ox, oy))
        d.text((ox, oy - 12), lab, font=lf, fill="#333333", anchor="ls")
        dashed(d, (TRIM[0] + ox, TRIM[1] + oy, TRIM[2] + ox, TRIM[3] + oy), "#e02020")
        dashed(d, (SAFE[0] + ox, SAFE[1] + oy, SAFE[2] + ox, SAFE[3] + oy), "#2060e0")
    pv.save(os.path.join(D, "anteprima.png"))

def verify():
    import cv2, numpy as np
    img = cv2.imread(os.path.join(D, "retro.jpg"))
    txt, _, _ = cv2.QRCodeDetector().detectAndDecode(img)
    print("QR decoded:", repr(txt))
    assert txt == "https://auralibris.com/"
    ok = True
    for k, b in boxes.items():
        inside = b[0] >= SAFE[0] and b[1] >= SAFE[1] and b[2] <= SAFE[2] and b[3] <= SAFE[3]
        ok &= inside
        print("%-9s %s %s" % (k, [round(v, 1) for v in b], "OK" if inside else "OUTSIDE"))
    assert ok
    for fn in ("fronte.jpg", "retro.jpg"):
        i = Image.open(os.path.join(D, fn))
        print(fn, i.size, i.mode, i.info.get("dpi"))

if __name__ == "__main__":
    fi = front()
    bi, n, MOD, P, pos = back()
    print("QR modules", n, "module px", MOD, "panel", P, "at", pos)
    preview(fi, bi)
    verify()

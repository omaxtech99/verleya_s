"""Make one lighter, colour-tinted, renamed bottle per fragrance from the single Velour cut-out.
Illustrative showcase imagery only (derived from one photo), not product photography."""
import sys, colorsys, numpy as np, cv2
from PIL import Image, ImageDraw, ImageFont, ImageFilter

src, font_path, out_dir = sys.argv[1], sys.argv[2], sys.argv[3]
CATALOG = [
    ('nova', 'NOVA', '#C5A875'), ('azure', 'AZURE', '#7FA6D1'), ('solara', 'SOLARA', '#E3A64F'),
    ('blanc', 'BLANC', '#D9CBB0'), ('rouge', 'ROUGE', '#D98A98'), ('ember', 'EMBER', '#D9824A'),
    ('cuir', 'CUIR', '#C49A72'), ('terra', 'TERRA', '#8FB08A'), ('velour', 'VELOUR', None),
    ('ambre', 'AMBRE', '#E0A838'), ('lumi', 'LUMI', '#EBD5D0'), ('aura', 'AURA', '#A9A2CC'),
]
base = Image.open(src).convert('RGBA')
W, H = base.size
rgb = np.asarray(base.convert('RGB')).astype(np.float32) / 255.0
alpha = np.asarray(base.getchannel('A'))
BOX = (160, 748, 516, 818)          # "VELOUR" lettering on the label
CAP_END = int(H * 0.265)             # gold cap stays gold
BASE_START = int(H * 0.80)           # dark glass base + gold VELREYA lettering untouched by tint

def remove_label(img):
    x0, y0, x1, y1 = BOX
    a = (img * 255).astype(np.uint8)
    reg = a[y0:y1, x0:x1].astype(int)
    r, g, b = reg[..., 0], reg[..., 1], reg[..., 2]
    lum = (r + g + b) / 3
    text = (g >= r * 0.93) | (lum < 75)
    mask = np.zeros(a.shape[:2], np.uint8)
    mask[y0:y1, x0:x1] = text.astype(np.uint8) * 255
    mask = cv2.dilate(mask, np.ones((5, 5), np.uint8), iterations=2)
    bgr = cv2.cvtColor(a, cv2.COLOR_RGB2BGR)
    fixed = cv2.inpaint(bgr, mask, 9, cv2.INPAINT_TELEA)
    fixed = cv2.GaussianBlur(fixed, (0, 0), 1.2) * (mask[..., None] / 255.0) + fixed * (1 - mask[..., None] / 255.0)
    return cv2.cvtColor(fixed.astype(np.uint8), cv2.COLOR_BGR2RGB).astype(np.float32) / 255.0

def brighten(img):
    out = np.power(np.clip(img, 0, 1), 0.72)                 # lift mid-tones and shadows
    lum = out.mean(axis=2, keepdims=True)
    out = out + (1 - lum) * 0.06                               # gentle shadow lift
    return np.clip(out * 1.04, 0, 1)

def tint(img, hex_color):
    t = tuple(int(hex_color[i:i + 2], 16) / 255 for i in (1, 3, 5))
    th, ts, tv = colorsys.rgb_to_hsv(*t)
    hsv = cv2.cvtColor((img * 255).astype(np.uint8), cv2.COLOR_RGB2HSV).astype(np.float32)
    h, s, v = hsv[..., 0], hsv[..., 1] / 255, hsv[..., 2] / 255
    rows = np.arange(H)[:, None]
    region = (rows > CAP_END) & (rows < BASE_START) & (s > 0.18)
    sat_scale = np.clip(ts / 0.5, 0.22, 1.15)
    new_h = th * 180
    new_s = np.clip(s * sat_scale, 0, 1)
    new_v = np.clip(v * (1.0 + (0.5 - min(ts, 0.5)) * 0.35), 0, 1)   # paler scents read lighter
    blend = np.clip((s - 0.18) / 0.2, 0, 1) * region
    hsv[..., 0] = np.where(blend > 0, new_h, h)
    hsv[..., 1] = (s * (1 - blend) + new_s * blend) * 255
    hsv[..., 2] = (v * (1 - blend) + new_v * blend) * 255
    return cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2RGB).astype(np.float32) / 255.0

def engrave(pil, name, hex_color):
    x0, y0, x1, y1 = BOX
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2 + 2
    size = 64
    font = ImageFont.truetype(font_path, size)
    def width(f): return sum(f.getlength(c) for c in name) + 6 * (len(name) - 1)
    while width(font) > 330 and size > 30:
        size -= 2; font = ImageFont.truetype(font_path, size)
    t = tuple(int(hex_color[i:i + 2], 16) for i in (1, 3, 5))
    ink = tuple(int(c * 0.28) for c in t) + (238,)
    shine = tuple(min(255, int(c * 0.9 + 40)) for c in t) + (120,)
    layer = Image.new('RGBA', pil.size, (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    x = cx - width(font) / 2
    for c in name:
        d.text((x, cy + 1), c, font=font, fill=shine, anchor='lm')
        d.text((x, cy), c, font=font, fill=ink, anchor='lm')
        x += font.getlength(c) + 6
    layer = layer.filter(ImageFilter.GaussianBlur(0.4))
    return Image.alpha_composite(pil, layer)

cleaned = remove_label(rgb)
for handle, name, accent in CATALOG:
    if accent is None:
        img = brighten(rgb)
        pil = Image.fromarray((img * 255).astype(np.uint8)); pil.putalpha(Image.fromarray(alpha))
    else:
        img = brighten(tint(cleaned, accent))
        pil = Image.fromarray((img * 255).astype(np.uint8)); pil.putalpha(Image.fromarray(alpha))
        pil = engrave(pil, name, accent)
    pil = pil.resize((420, round(420 * H / W)), Image.LANCZOS)
    pil.save(f'{out_dir}/bottle-{handle}.webp', 'WEBP', quality=84, method=6)
print('done')

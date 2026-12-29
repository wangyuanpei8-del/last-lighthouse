from PIL import Image
import numpy as np, os
S = 176; W = Image.new('RGBA', (S * 6, S * 4))
for i in range(23):
    b, w = [np.asarray(Image.open(f'/tmp/port_{i}{c}.png').convert('RGB')).astype(float) for c in 'bw']
    a = np.clip(1 - (w - b).mean(2) / max(1, (w - b).max()), 0, 1)
    c = np.clip(b / np.maximum(a, .02)[..., None], 0, 255)
    im = Image.fromarray(np.dstack([c, a * 255]).astype('uint8'), 'RGBA').resize((S, S), Image.LANCZOS)
    W.paste(im, (i % 6 * S, i // 6 * S))
out = os.path.join(os.path.dirname(__file__), '../assets/port.webp'); W.save(out, quality=86, method=6); print(os.path.getsize(out) // 1024, 'KB')
bg = Image.new('RGBA', W.size, (28, 44, 58, 255)); bg.alpha_composite(W); bg.convert('RGB').save('/tmp/port.png')

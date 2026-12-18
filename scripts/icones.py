"""Gera todos os ícones do Friend Mesh a partir do mesmo desenho: o anel de progresso rosa sobre branco.
Uso: python scripts/icones.py (precisa do Pillow). O vetor está em assets/images/icon.svg e, no iOS 26, em assets/expo.icon."""
import math
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
PINK, WHITE = (230, 37, 140), (255, 255, 255)
S = 2048  # desenha grande e reduz: bordas lisas
RADIUS, STROKE, SWEEP = 146 / 512, 72 / 512, 360 * 748.3 / 917.3


def ring(scale=1.0, color=PINK):
    """O anel inteiro bem claro e, por cima, o trecho cheio, que começa no alto e tem as pontas redondas."""
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    r, w = RADIUS * scale * S, STROKE * scale * S
    out = r + w / 2
    box = [S / 2 - out, S / 2 - out, S / 2 + out, S / 2 + out]
    draw.ellipse(box, outline=(*color, 77), width=round(w))
    draw.arc(box, -90, -90 + SWEEP, fill=(*color, 255), width=round(w))
    for angle in (-90, -90 + SWEEP):
        x, y = S / 2 + r * math.cos(math.radians(angle)), S / 2 + r * math.sin(math.radians(angle))
        draw.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=(*color, 255))
    return img


def save(img, path, size, mode="RGBA"):
    img.resize((size, size), Image.LANCZOS).convert(mode).save(ROOT / path, optimize=True)


white = Image.new("RGBA", (S, S), (*WHITE, 255))
full = white.copy()
full.alpha_composite(ring())
corners = Image.new("L", (S, S), 0)
ImageDraw.Draw(corners).rounded_rectangle([0, 0, S, S], 0.22 * S, fill=255)
rounded = full.copy()
rounded.putalpha(corners)

# O sistema recorta os cantos destes.
save(full, "assets/images/icon.png", 1024, "RGB")
save(full, "public/apple-touch-icon.png", 180, "RGB")
save(full, "public/icon-maskable-512.png", 512, "RGB")
# Estes já saem com os cantos redondos.
save(rounded, "public/icon-192.png", 192)
save(rounded, "public/icon-512.png", 512)
save(rounded, "assets/images/splash-icon.png", 512)
save(rounded, "assets/images/favicon.png", 48)
save(rounded, "public/favicon.png", 48)
# Android: fundo e desenho em camadas, com o anel um pouco menor para caber no recorte.
save(white, "assets/images/android-icon-background.png", 512, "RGB")
save(ring(0.82), "assets/images/android-icon-foreground.png", 512)
save(ring(0.82, WHITE), "assets/images/android-icon-monochrome.png", 432)
print("ok")

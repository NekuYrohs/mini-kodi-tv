#!/usr/bin/env python3
"""Generate subtle, seamless, original CRT cabinet-material textures."""
from pathlib import Path
import math
import random
from PIL import Image

OUT = Path(__file__).resolve().parent
SIZE = 64
# RGB means keep the palettes almost neutral; variation is deliberately tiny.
PALETTES = {
    "bvm32-metal.png": ((57, 59, 60), 11),       # anthracite metallisé
    "bvm24-metal.png": ((49, 53, 57), 17),       # anthracite studio, plus froid
    "regie-metal.png": ((91, 92, 91), 23),       # gris neutre
    "megaview-metal.png": ((79, 75, 70), 31),    # gris-brun Diamondtron
}


def tile_field(seed: int) -> list[list[float]]:
    """Periodic Fourier detail, normalized to ±1 and therefore seam-safe."""
    rng = random.Random(seed)
    modes = []
    # Integer frequencies make every component exactly periodic at tile edges.
    for kx, ky, weight in ((1, 0, .40), (2, 0, .23), (3, 1, .13),
                           (1, 2, .10), (4, 2, .08), (5, 1, .06)):
        modes.append((kx, ky, weight, rng.random() * math.tau))
    norm = sum(m[2] for m in modes)
    rows = []
    for y in range(SIZE):
        row = []
        for x in range(SIZE):
            v = sum(w * math.cos(math.tau * (kx*x + ky*y) / SIZE + phase)
                    for kx, ky, w, phase in modes) / norm
            row.append(v)
        rows.append(row)
    return rows


def make_texture(name: str, base: tuple[int, int, int], seed: int) -> None:
    field = tile_field(seed)
    rng = random.Random(seed + 9001)
    # Keep total luminance deviation below 2: restrained, low-contrast cabinet grain.
    image = Image.new("RGB", (SIZE, SIZE))
    pixels = []
    for y in range(SIZE):
        for x in range(SIZE):
            # At most ±1.2 from broad periodic grain, plus a tiny deterministic dither.
            grain = field[y][x] * 1.2 + rng.choice((-0.25, 0.0, 0.25))
            pixels.append(tuple(max(0, min(255, round(c + grain * channel_scale)))
                                 for c, channel_scale in zip(base, (1.0, .92, .84))))
    image.putdata(pixels)
    image.save(OUT / name, format="PNG", optimize=True)


def main() -> None:
    for filename, (base, seed) in PALETTES.items():
        make_texture(filename, base, seed)
        print(f"Wrote {filename}")


if __name__ == "__main__":
    main()

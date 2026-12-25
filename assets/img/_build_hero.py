"""Pixel Lebanon map: sharp squares only, original theme colors, Bekaa blinks."""
from __future__ import annotations

import json
import math
import random
import urllib.request
from pathlib import Path

OUT = Path(__file__).with_name("hero.svg")
SOURCE = "https://raw.githubusercontent.com/georgique/world-geojson/master/countries/lebanon.json"
USER_AGENT = "TukTukJiMap/1.0"

# First hero.svg + site tokens
LAND = "#1F5D3B"
ON = "#F6FFC2"
OFF = "#14211D"
WAVE = "#D6FF3C"

# Bekaa valley (lon/lat), including Baalbek, Zahlé, Hermel, Rashaya
BEKAA = (35.78, 36.42, 33.48, 34.42)


def fetch_main_ring() -> list[tuple[float, float]]:
    req = urllib.request.Request(SOURCE, headers={"User-Agent": USER_AGENT})
    data = json.loads(urllib.request.urlopen(req, timeout=30).read())
    rings: list[list[tuple[float, float]]] = []
    for feat in data["features"]:
        geom = feat["geometry"]
        polys = [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]
        for poly in polys:
            ring = [(float(x), float(y)) for x, y in poly[0]]
            if ring[0] != ring[-1]:
                ring.append(ring[0])
            rings.append(ring)
    rings.sort(key=len, reverse=True)
    return rings[0]


def point_in_poly(x: float, y: float, poly: list[tuple[float, float]]) -> bool:
    inside = False
    n = len(poly)
    j = n - 1
    for i in range(n):
        xi, yi = poly[i]
        xj, yj = poly[j]
        if ((yi > y) != (yj > y)) and (x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi):
            inside = not inside
        j = i
    return inside


def main() -> None:
    ring = fetch_main_ring()
    lons = [p[0] for p in ring]
    lats = [p[1] for p in ring]
    lon0, lon1 = min(lons), max(lons)
    lat0, lat1 = min(lats), max(lats)
    lat_mid = (lat0 + lat1) / 2
    kx = math.cos(math.radians(lat_mid))
    xspan = (lon1 - lon0) * kx
    yspan = lat1 - lat0
    pad = 8
    height = 860
    width = round(height * xspan / yspan)
    inner_w, inner_h = width - 2 * pad, height - 2 * pad
    scale = min(inner_w / xspan, inner_h / yspan)
    ox = (width - xspan * scale) / 2
    oy = (height - yspan * scale) / 2

    def proj(lon: float, lat: float) -> tuple[float, float]:
        x = ox + (lon - lon0) * kx * scale
        y = oy + (lat1 - lat) * scale
        return x, y

    poly = [proj(lon, lat) for lon, lat in ring]
    bx0, bx1, by0, by1 = BEKAA
    bekaa_box = (*proj(bx0, by1), *proj(bx1, by0))  # x0,y0,x1,y1 (north y is smaller)

    def in_bekaa(cx: float, cy: float) -> bool:
        x0, y0, x1, y1 = bekaa_box
        return min(x0, x1) <= cx <= max(x0, x1) and min(y0, y1) <= cy <= max(y0, y1)

    cell, gap = 12, 3
    step = cell + gap
    rng = random.Random(11)
    spots: list[tuple[float, float, bool]] = []

    y = pad
    while y + cell <= height - pad:
        x = pad
        while x + cell <= width - pad:
            cx, cy = x + cell / 2, y + cell / 2
            if point_in_poly(cx, cy, poly):
                spots.append((x, y, in_bekaa(cx, cy)))
            x += step
        y += step

    palette = [LAND, ON, OFF, WAVE]
    n = len(spots)
    fills = [palette[i % len(palette)] for i in range(n)]
    rng.shuffle(fills)

    land: list[str] = []
    counts: dict[str, int] = {c: 0 for c in palette}
    for (x, y, _), color in zip(spots, fills):
        counts[color] += 1
        land.append(
            f'<rect x="{x:.0f}" y="{y:.0f}" width="{cell}" height="{cell}" fill="{color}"/>'
        )

    blink_kinds = ["on", "off", "wave"]
    blink_candidates = [s for s in spots if s[2]] + [s for s in spots if not s[2] and rng.random() < 0.12]
    rng.shuffle(blink_candidates)
    # Keep Bekaa dense; pad with a few coastal blinks. Kinds stay equal.
    blink_n = min(len(blink_candidates), max(len([s for s in spots if s[2]]), 120))
    blink_n -= blink_n % 3
    blinks: list[str] = []
    blink_counts = {k: 0 for k in blink_kinds}
    for i, (x, y, _) in enumerate(blink_candidates[:blink_n]):
        cls = blink_kinds[i % 3]
        blink_counts[cls] += 1
        delay = rng.random() * 5
        blinks.append(
            f'<rect x="{x:.0f}" y="{y:.0f}" width="{cell}" height="{cell}" class="{cls}" style="animation-delay:-{delay:.2f}s"/>'
        )

    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}" role="img" aria-label="Map of Lebanon">
<style>
.on{{fill:{ON};opacity:0;animation:on 4s ease-in-out infinite}}
.off{{fill:{OFF};opacity:0;animation:off 5s ease-in-out infinite}}
.wave{{fill:{WAVE};opacity:0;animation:wave 5s ease-out infinite}}
@keyframes on{{0%,100%{{opacity:0}}45%{{opacity:0}}55%{{opacity:1}}70%{{opacity:.9}}85%{{opacity:0}}}}
@keyframes off{{0%,100%{{opacity:0}}40%{{opacity:0}}50%{{opacity:.85}}75%{{opacity:.85}}85%{{opacity:0}}}}
@keyframes wave{{0%{{opacity:0}}6%{{opacity:.95}}22%{{opacity:0}}100%{{opacity:0}}}}
@media (prefers-reduced-motion:reduce){{.on,.off,.wave{{animation:none}}}}
</style>
<g>
{chr(10).join(land)}
</g>
<g>
{chr(10).join(blinks)}
</g>
</svg>
'''
    OUT.write_text(svg, encoding="utf-8")
    print(
        f"wrote {OUT.name} {width}x{height} land={n} fills={counts} "
        f"blinks={len(blinks)} blink_kinds={blink_counts} bytes={OUT.stat().st_size}"
    )


if __name__ == "__main__":
    main()

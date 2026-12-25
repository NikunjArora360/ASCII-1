// Shape matching: compare the ink in six zones of a cell (2 across, 3 down) with every glyph.

// tiles: one alpha mask (w x h) per glyph.
export function buildShapeTable(tiles, w, h) {
  const zones = tiles.map(t => {
    const z = [0, 0, 0, 0, 0, 0];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      z[Math.floor((y * 3) / h) * 2 + Math.floor((x * 2) / w)] += t[y * w + x];
    }
    return z;
  });
  const max = z => Math.max(1, ...zones.map(v => v[z]));
  const tops = [0, 1, 2, 3, 4, 5].map(max);
  return zones.map(z => z.map((v, k) => v / tops[k]));
}

export function shapeMatcher(table) {
  const cache = new Map(), q = [0, 0, 0, 0, 0, 0];
  return z => {
    const top = Math.max(z[0], z[1], z[2], z[3], z[4], z[5]);
    if (top < 0.05) return 0;
    let key = 0;
    for (let k = 0; k < 6; k++) {
      // Push zones apart, so an edge crossing the cell finds a glyph with that edge.
      const n = Math.round(Math.pow(z[k] / top, 1.7) * top * 9);
      q[k] = n / 9;
      key = key * 10 + n;
    }
    let best = cache.get(key);
    if (best !== undefined) return best;
    let score = Infinity;
    for (let i = 0; i < table.length; i++) {
      let s = 0;
      for (let k = 0; k < 6; k++) s += (table[i][k] - q[k]) ** 2;
      if (s < score) { score = s; best = i; }
    }
    cache.set(key, best);
    return best;
  };
}

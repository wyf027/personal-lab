// A fixed tile grid keeps the scenery crisp at any screen size.
import { writeFile } from 'node:fs/promises'

const shapes = []
let seed = 43
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const rect = (x, y, w, h, fill) => shapes.push(`<path fill="${fill}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`)
const path = (fill, d) => shapes.push(`<path fill="${fill}" d="${d}"/>`)
const W = 400,
  H = 150
const sun = '#ff8150',
  paper = '#fff9ea'
for (let y = -14; y <= 14; y++) {
  const r = Math.round(Math.sqrt(14.5 ** 2 - y * y))
  rect(332 - r, 34 + y, r * 2, 1, sun)
}
for (const [x, y, w] of [
  [316, 39, 15],
  [329, 42, 21],
  [314, 45, 30],
  [325, 48, 24],
])
  rect(x, y, w, 1, paper)
function cloud(x, y, s) {
  shapes.push(`<g transform="translate(${x} ${y}) scale(${s})">`)
  path('#e2dfd1', 'M0 8h5V6h4V3h5V1h8v2h3v3h5v2h7v2H0z')
  path('#fffef7', 'M1 8h5V6h4V3h5V1h6v2h3v3h5v2H1z')
  rect(3, 11, 9, 1, '#e2dfd1')
  rect(34, 12, 7, 1, '#e2dfd1')
  shapes.push('</g>')
}
cloud(23, 22, 1)
cloud(61, 42, 0.55)
cloud(344, 31, 0.85)
cloud(309, 52, 0.5)
cloud(376, 17, 0.5)
const bird = 'M0 0h2v1h2v1h1V1h2V0h2v1H7v1H6v1H3V2H2V1H0z'
for (const [x, y, k] of [
  [48, 17, 1],
  [60, 11, 0.68],
  [65, 20, 0.54],
  [358, 19, 0.77],
  [368, 12, 0.56],
])
  shapes.push(`<path fill="#555c4c" transform="translate(${x} ${y}) scale(${k})" d="${bird}"/>`)
function ridge(points, fill, light, noise) {
  let d = 'M0 150',
    heights = [],
    i = 1,
    jitter = 0
  for (let x = 0; x < W; x++) {
    if (x > points[i][0]) i++
    const [a, b] = points[i - 1],
      [c, e] = points[i]
    jitter = 0.65 * jitter + (random() - 0.5) * noise
    let y = Math.round(b + ((e - b) * (x - a)) / (c - a) + jitter)
    heights[x] = y
    d += 'V' + y + 'h1'
  }
  path(fill, d + 'V150Z')
  if (light) {
    for (let x = 0; x < W; x++) {
      if (heights[x] > 110 || (x > 106 && x < 294)) continue
      const slope = heights[x + 1] - heights[x - 1]
      if (slope > 0 && random() > 0.4) {
        const dy = Math.floor(random() * 3)
        rect(x, heights[x] + dy, 1, 1 + Math.floor(random() * 4), light)
      }
    }
  }
  return heights
}
ridge(
  [
    [0, 51],
    [12, 45],
    [34, 61],
    [56, 50],
    [88, 75],
    [105, 68],
    [155, 96],
    [240, 98],
    [283, 76],
    [305, 83],
    [351, 51],
    [364, 58],
    [386, 39],
    [400, 48],
  ],
  '#e6e4cf',
  '#f9f4de',
  2.5,
)
ridge(
  [
    [0, 55],
    [10, 63],
    [17, 61],
    [45, 73],
    [65, 66],
    [90, 83],
    [114, 79],
    [174, 112],
    [224, 102],
    [316, 78],
    [333, 64],
    [345, 72],
    [380, 56],
    [400, 63],
  ],
  '#ccd2b7',
  '#e9e7cc',
  2.9,
)
const far = ridge(
  [
    [0, 66],
    [26, 77],
    [53, 74],
    [87, 89],
    [118, 85],
    [157, 120],
    [240, 130],
    [323, 77],
    [351, 80],
    [387, 67],
    [400, 59],
  ],
  '#a9b69a',
  '#cad0b0',
  2,
)
const pine = (x, b, h, fill) => {
  let d = ''
  for (let y = 0; y < h; y++) {
    const tier = y / (h * 0.84)
    const r = Math.floor((0.7 + tier * h * 0.195) * (0.6 + 0.4 * ((tier * 4) % 1)))
    d += 'M' + (x - r) + ' ' + (b - h + y) + 'h' + (r * 2 + 1) + 'v1h-' + (r * 2 + 1) + 'Z'
  }
  path(fill, d)
}
for (let x = 0; x < W; x += 1 + Math.floor(random() * 3)) {
  if (x < 83 || x > 317) pine(x, far[x] + 3, 4 + Math.floor(random() * 8), '#a9b69a')
}
const near = ridge(
  [
    [0, 78],
    [30, 85],
    [62, 80],
    [107, 107],
    [205, 144],
    [313, 104],
    [372, 79],
    [400, 74],
  ],
  '#7d9276',
  '#9cae88',
  1.4,
)
for (let x = 0; x < W; x += 2 + Math.floor(random() * 4)) {
  if (x < 74 || x > 326) pine(x, near[x] + 3, 8 + Math.floor(random() * 12), '#7d9276')
}
const bank = ridge(
  [
    [0, 87],
    [20, 94],
    [62, 102],
    [93, 115],
    [206, 146],
    [322, 125],
    [369, 90],
    [400, 87],
  ],
  '#465e51',
  '#71856b',
  2,
)
for (let x = 0; x < W; x += 3 + Math.floor(random() * 4)) {
  if (x < 62 || x > 338) pine(x, bank[x] + 2, 8 + Math.floor(random() * 20), '#465e51')
}
ridge(
  [
    [0, 91],
    [44, 109],
    [125, 135],
    [201, 150],
    [307, 140],
    [375, 105],
    [400, 94],
  ],
  '#263f36',
  '#48604e',
  1.2,
)
for (const [x, y, h] of [
  [1, 102, 39],
  [10, 104, 28],
  [17, 109, 40],
  [26, 109, 24],
  [33, 109, 17],
  [356, 113, 18],
  [365, 113, 30],
  [377, 108, 24],
  [385, 104, 42],
  [395, 108, 34],
  [400, 107, 51],
])
  pine(x, y, h, '#263f36')
await writeFile(
  new URL('../dist/landscape.svg', import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" shape-rendering="crispEdges">${shapes.join('')}</svg>`,
)

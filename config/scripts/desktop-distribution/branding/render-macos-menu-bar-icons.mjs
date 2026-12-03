import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { PNG } from 'pngjs'

const root = path.resolve(import.meta.dirname, '../../../..')
const mark = readFileSync(path.join(root, 'assets/brand/tavro-mark.svg'), 'utf8')
const pathData = /<path fill="#fff" d="([^"]+)"\/>/.exec(mark)?.[1]
assert(pathData, 'Tavro mark must contain one filled path')

const tokens = [...pathData.matchAll(/[a-z]|[-+]?(?:\d*\.\d+|\d+\.?\d*)(?:e[-+]?\d+)?/gi)].map(
  ([token]) => token
)
assert.equal(tokens.join(''), pathData.replace(/[\s,]+/g, ''), 'Unsupported Tavro mark path syntax')

const points = []
let command = ''
let cursorX = 0
let cursorY = 0
let startX = 0
let startY = 0
let tokenIndex = 0

while (tokenIndex < tokens.length) {
  if (/^[a-z]$/i.test(tokens[tokenIndex])) {
    command = tokens[tokenIndex++]
  }

  const relative = command === command.toLowerCase()
  const upper = command.toUpperCase()
  if (upper === 'M' || upper === 'L') {
    const x = Number(tokens[tokenIndex++])
    const y = Number(tokens[tokenIndex++])
    cursorX = relative ? cursorX + x : x
    cursorY = relative ? cursorY + y : y
    points.push([cursorX, cursorY])
    if (upper === 'M') {
      startX = cursorX
      startY = cursorY
      command = relative ? 'l' : 'L'
    }
  } else if (upper === 'H') {
    const x = Number(tokens[tokenIndex++])
    cursorX = relative ? cursorX + x : x
    points.push([cursorX, cursorY])
  } else if (upper === 'V') {
    const y = Number(tokens[tokenIndex++])
    cursorY = relative ? cursorY + y : y
    points.push([cursorX, cursorY])
  } else if (upper === 'Z') {
    cursorX = startX
    cursorY = startY
    command = ''
  } else {
    throw new Error(`Unsupported Tavro mark path command: ${command}`)
  }
}

const OUTPUT_WIDTH = 22
const OUTPUT_HEIGHT = 14
const SUPERSAMPLING = 4
const VIEWBOX = { x: 12, y: 14, width: 40, height: 38 }
const fit = Math.min(OUTPUT_WIDTH / VIEWBOX.width, OUTPUT_HEIGHT / VIEWBOX.height)
const left = (OUTPUT_WIDTH - VIEWBOX.width * fit) / 2
const top = (OUTPUT_HEIGHT - VIEWBOX.height * fit) / 2

function contains(x, y) {
  let inside = false
  for (
    let current = 0, previous = points.length - 1;
    current < points.length;
    previous = current++
  ) {
    const [x1, y1] = points[current]
    const [x2, y2] = points[previous]
    const crosses = y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1
    if (crosses) {
      inside = !inside
    }
  }
  return inside
}

function render(scale) {
  const width = OUTPUT_WIDTH * scale
  const height = OUTPUT_HEIGHT * scale
  const data = Buffer.alloc(width * height * 4)
  const sampleCount = SUPERSAMPLING * SUPERSAMPLING

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      let covered = 0
      for (let sampleY = 0; sampleY < SUPERSAMPLING; sampleY += 1) {
        for (let sampleX = 0; sampleX < SUPERSAMPLING; sampleX += 1) {
          const screenX = (x + (sampleX + 0.5) / SUPERSAMPLING) / scale
          const screenY = (y + (sampleY + 0.5) / SUPERSAMPLING) / scale
          const pathX = (screenX - left) / fit + VIEWBOX.x
          const pathY = (screenY - top) / fit + VIEWBOX.y
          if (contains(pathX, pathY)) {
            covered += 1
          }
        }
      }

      const offset = (y * width + x) * 4
      data[offset + 3] = Math.round((covered / sampleCount) * 255)
    }
  }

  return PNG.sync.write({ width, height, data })
}

const outputDirectory = path.join(root, 'assets/brand/png')
mkdirSync(outputDirectory, { recursive: true })

for (const scale of [1, 2]) {
  const suffix = scale === 1 ? '' : '@2x'
  const outputPath = path.join(outputDirectory, `tavro-menu-bar-template${suffix}.png`)
  const png = render(scale)
  const image = PNG.sync.read(png)
  const alpha = image.data.filter((_, index) => index % 4 === 3)

  assert.equal(image.width, OUTPUT_WIDTH * scale)
  assert.equal(image.height, OUTPUT_HEIGHT * scale)
  assert(
    alpha.some((value) => value > 0),
    'Menu bar icon has no visible pixels'
  )
  assert(
    alpha.some((value) => value === 255),
    'Menu bar icon has no opaque pixels'
  )
  writeFileSync(outputPath, png)
  console.log(`[branding] ${path.relative(root, outputPath)} (${image.width}x${image.height})`)
}

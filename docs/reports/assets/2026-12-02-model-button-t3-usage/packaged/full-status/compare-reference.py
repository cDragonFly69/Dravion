import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont


directory = Path(__file__).resolve().parent
assets = directory.parent.parent
reference = Image.open(assets / 'reference.png').convert('RGB')
page = Image.open(directory / 'chat-max-fast.png').convert('RGB')
receipt = json.loads((directory / 'packaged-ui.json').read_text())
checks = json.loads((assets / 'model-button-checks.json').read_text())['pixelComparison']
box = receipt['selected']['box']
left, top = round(box['x']) - 18, round(box['y']) - 6
actual = page.crop((left, top, left + reference.width, top + reference.height))

def ink_bounds(image, region):
    x0, y0, x1, y1, threshold = region
    pixels = [
        (x, y) for x in range(x0, x1) for y in range(y0, y1)
        if min(image.getpixel((x, y))) > threshold
    ]
    xs, ys = zip(*pixels)
    return [min(xs), min(ys), max(xs), max(ys)]

regions = checks['regionsAndMinRGBThresholds']
bounds = {}
for name, region in regions.items():
    source = ink_bounds(reference, region)
    capture = ink_bounds(actual, region)
    assert source == checks['referenceInkBounds'][name]
    bounds[name] = {'reference': source, 'packaged': capture, 'deltas': [a - b for a, b in zip(capture, source)]}

scale, heading = 3, 32
row_height = heading + reference.height * scale
panel = Image.new('RGB', (reference.width * scale, row_height * 2), '#17171c')
draw = ImageDraw.Draw(panel)
font = ImageFont.load_default(size=17)
for i, (label, frame) in enumerate([('Reference', reference), ('Tavro  |  Signed desktop capture', actual)]):
    y = i * row_height
    draw.text((12, y + 7), label, font=font, fill='#eeeef0')
    panel.paste(frame.resize((frame.width * scale, frame.height * scale), Image.Resampling.NEAREST), (0, y + heading))
panel.save(directory / 'reference-comparison.png')
(directory / 'reference-bounds.json').write_text(json.dumps({
    'capture': 'chat-max-fast.png',
    'reference': '../../reference.png',
    'captureCropTopLeft': [left, top],
    'cropSize': list(reference.size),
    'cssButtonSize': [box['width'], box['height']],
    'coordinateOrder': 'inclusive left, top, right, bottom at 1x',
    'bounds': bounds,
}, indent=2) + '\n')

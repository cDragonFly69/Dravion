"""Compare recorded Muyu synthetic CSS measurements with an isolated Dravion window."""
import argparse
import json
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--window', type=Path, required=True)
args = parser.parse_args()
root = Path(__file__).resolve().parent
reference = json.loads((root / 'muyu-style-measurements.json').read_text())['results']
actual = json.loads((args.window / 'claude-geometry.json').read_text())
properties = {
    'column': ['gap', 'width'],
    'body': ['font', 'size', 'line'],
    'user': ['font', 'size', 'line', 'padding', 'radius', 'border'],
    'composer': ['padding', 'radius', 'border', 'width', 'height'],
    'reasoning': ['size', 'line', 'padding', 'radius', 'height'],
    'tool': ['size', 'line', 'padding', 'radius', 'height'],
    'codeHeader': ['height', 'padding'],
    'code': ['font', 'size', 'line', 'padding'],
    'table': ['size', 'line'],
}
checks = []
for target in reference:
    window = next(item for item in actual if item['label'] == target['theme'] + '-wide')
    for element, fields in properties.items():
        for field in fields:
            expected, observed = target[element][field], window[element][field]
            checks.append({'theme': target['theme'], 'element': element, 'property': field,
                           'reference': expected, 'actual': observed, 'passed': expected == observed})
result = {'basis': 'Selected computed-style and geometry properties; not an entire-window pixel comparison',
          'referenceVersion': 'Muyu 2.0.5', 'window': str(args.window),
          'checks': checks, 'passed': all(item['passed'] for item in checks)}
(root / 'metric-comparison.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n')
print(json.dumps({'checks': len(checks), 'failures': [item for item in checks if not item['passed']], 'passed': result['passed']}, ensure_ascii=False))
raise SystemExit(0 if result['passed'] else 1)

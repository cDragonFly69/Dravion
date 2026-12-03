"""Add a second generated image to the stopped, isolated light QA fixture only."""
import json
from pathlib import Path
import sqlite3
import subprocess
from PIL import Image, ImageOps

data = Path('/tmp/dravion-image-overlay-20261110/data-light')
processes = subprocess.run(['pgrep', '-f', '/tmp/dravion-image-overlay-20261110/.*/Contents/MacOS/Relay'],
                           capture_output=True, text=True)
assert processes.returncode == 1, 'Quit QA before changing its fixture'
source = data/'image-generation-fixture.png'
target = data/'image-preview-second.png'
with Image.open(source) as artwork:
    ImageOps.mirror(artwork).save(target)
with sqlite3.connect(data/'workforce/workforce.sqlite') as database:
    rows = database.execute('SELECT id, body FROM messages WHERE id LIKE ?', ('artifact-fixture-%',)).fetchall()
    assert len(rows) == 2
    for identifier, body in rows:
        message = json.loads(body)
        message['imageGenerations'][0]['paths'] = [str(source), str(target)]
        database.execute('UPDATE messages SET body = ? WHERE id = ?',
                         (json.dumps(message, ensure_ascii=False), identifier))
print('Updated two isolated fixture messages with two generated images each.')

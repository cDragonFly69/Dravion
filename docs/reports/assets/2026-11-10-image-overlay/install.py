"""Reuse the audited navigation installer with this delivery's candidate and snapshots."""
import importlib.util
from pathlib import Path
import sys

assets = Path(__file__).resolve().parent
source = assets.parent/'2026-11-10-workspace-navigation/install.py'
spec = importlib.util.spec_from_file_location('navigation_installer', source)
installer = importlib.util.module_from_spec(spec)
spec.loader.exec_module(installer)
installer.ASSETS = assets
installer.WORK = Path('/tmp/dravion-image-overlay-20261110')
installer.STAGING = Path('/Applications/.Dravion-image-overlay-20261110.app')
installer.BACKUP = installer.WORK/'previous-installed.app'
installer.PREPARED = installer.WORK/'installation-prepared.json'

if __name__ == '__main__':
    {'prepare': installer.prepare, 'install': installer.install}[sys.argv[1]]()

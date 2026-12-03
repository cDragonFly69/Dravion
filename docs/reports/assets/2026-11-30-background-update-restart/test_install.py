import importlib.util
import tempfile
import unittest
from pathlib import Path

INSTALLER_PATH = Path(__file__).with_name('install.py')
SPEC = importlib.util.spec_from_file_location('background_update_installer', INSTALLER_PATH)
INSTALLER = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(INSTALLER)


class PreviousCopyPathTests(unittest.TestCase):
    def test_reinstall_preserves_existing_rollback_copy(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            rollback = Path(temporary_directory) / 'previous-Tavro.app'
            rollback.mkdir()

            selected = INSTALLER.select_previous_copy_path(rollback, '1.4.214-local.1')

            self.assertNotEqual(selected, rollback)
            self.assertEqual(selected.parent, rollback.parent)
            self.assertFalse(selected.exists())
            self.assertTrue(rollback.is_dir())

    def test_bundle_version_cannot_escape_backup_directory(self):
        with tempfile.TemporaryDirectory() as temporary_directory:
            rollback = Path(temporary_directory) / 'previous-Tavro.app'
            rollback.mkdir()

            selected = INSTALLER.select_previous_copy_path(rollback, '../outside')

            self.assertEqual(selected.parent, rollback.parent)


if __name__ == '__main__':
    unittest.main()

"""CLI path coercion for obs gap backfill sources (no database)."""
import unittest
from pathlib import Path

from rwcwx.cumulus_interval import as_path, parse_monthly_log

FIX = Path(__file__).parent / "fixtures" / "cumulus_interval"


class AsPathTest(unittest.TestCase):
    """Prod Python 3.8 / Click can pass --backup-dir / --json-dir / --monthly-log as bytes."""

    def test_str_path(self):
        p = as_path("/tmp/backup")
        self.assertIsInstance(p, Path)
        self.assertEqual(p, Path("/tmp/backup"))

    def test_bytes_path(self):
        p = as_path(b"/tmp/backup")
        self.assertIsInstance(p, Path)
        self.assertEqual(p, Path("/tmp/backup"))
        # Path(bytes) raises on 3.8+; decoded Path must support join
        self.assertEqual(str(p / "obs.csv"), "/tmp/backup/obs.csv")

    def test_path_instance(self):
        src = Path("/var/www/rwc/html/cumulus")
        self.assertEqual(as_path(src), src)

    def test_sibling_cli_path_args(self):
        for raw in (b"/data/Dec26log.txt", "/data/Dec26log.txt", Path("/data/Dec26log.txt")):
            self.assertEqual(as_path(raw), Path("/data/Dec26log.txt"))

    def test_parse_monthly_log_accepts_bytes_path(self):
        path_bytes = str(FIX / "Dec26log_sample.txt").encode()
        rows = parse_monthly_log(path_bytes)
        self.assertGreater(len(rows), 0)
        self.assertEqual(rows[0]["intemp"], 19.9)


if __name__ == "__main__":
    unittest.main()

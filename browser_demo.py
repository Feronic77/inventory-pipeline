import json
from pathlib import Path
import tempfile

ROOT = Path(__file__).resolve().parent
import import_stock as stock



def stock_demo(north, south):
    with tempfile.TemporaryDirectory() as directory:
        folder = Path(directory)
        files = [folder / "north.csv", folder / "south.csv"]
        for path, text in zip(files, (north, south)):
            path.write_text(text, encoding="utf-8")
        return stock.ingest(files, folder / "stock.sqlite3")


def run_demo(tool, data):
    if tool != "stock" or not isinstance(data, dict):
        raise ValueError("Invalid input or endpoint.")
    north, south = data.get("north"), data.get("south")
    if not all(isinstance(text, str) and 0 < len(text) <= 8000 for text in (north, south)):
        raise ValueError("Provide both CSV batches, each at most 8,000 characters.")
    return stock_demo(north, south)

import argparse
from contextlib import closing
import csv
import json
from pathlib import Path
import sqlite3

FIELDS = {'item', 'location', 'quantity'}


def ingest(files, database):
    rejected = []
    with closing(sqlite3.connect(database)) as db, db:
        db.execute('''CREATE TABLE IF NOT EXISTS batches (
            source TEXT, row_number INTEGER, item TEXT, location TEXT,
            quantity INTEGER NOT NULL CHECK (quantity >= 0),
            PRIMARY KEY (source, row_number)
        )''')
        # Start the transaction before reading input so every supplied batch
        # is replaced together, or all previous data survives a failure.
        db.execute('BEGIN IMMEDIATE')
        for path in files:
            source = str(path.resolve())
            with path.open(encoding='utf-8-sig', newline='') as stream:
                reader = csv.DictReader(stream)
                if not FIELDS <= set(reader.fieldnames or []):
                    raise ValueError(f'{path.name}: expected item, location and quantity')
                db.execute('DELETE FROM batches WHERE source = ?', (source,))
                for row in reader:
                    try:
                        item = (row['item'] or '').strip().upper()
                        location = (row['location'] or '').strip().casefold()
                        quantity = int(row['quantity'] or '')
                        if not item or not location or not 0 <= quantity <= 1_000_000:
                            raise ValueError
                    except ValueError:
                        rejected.append({'file': path.name, 'line': reader.line_num,
                                         'reason': 'Expected an item, a location and a valid quantity'})
                        continue
                    db.execute('INSERT INTO batches VALUES (?, ?, ?, ?, ?)',
                               (source, reader.line_num, item, location, quantity))
        summary = db.execute('''SELECT item, location, SUM(quantity)
                                FROM batches GROUP BY item, location
                                ORDER BY item, location''').fetchall()
    return {'stock': [dict(item=i, location=l, quantity=q) for i,l,q in summary],
            'rejected': rejected}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Import stock snapshots from CSV files')
    parser.add_argument('files', nargs='+', type=Path)
    parser.add_argument('--database', default='stock.sqlite3', type=Path)
    args = parser.parse_args()
    try:
        print(json.dumps(ingest(args.files, args.database), indent=2))
    except (OSError, sqlite3.Error, ValueError) as error:
        parser.exit(1, f'Import failed: {error}\n')

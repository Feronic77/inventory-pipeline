# Inventory Import Monitor

[Open the public browser demo](https://feronic77.github.io/inventory-pipeline/). The demo runs the original Python functions in a browser worker, with synthetic fixtures.

## Local browser interface

Open PowerShell in this repository and run:

```powershell
python .\workbench\server.py
```

When PowerShell prints **Inventory Import Monitor is ready**, open <http://127.0.0.1:8011>. The browser interface runs the same Python functions as the command-line tool. Python 3.11 or later is required.

## Command-line demo

```powershell
python .\import_stock.py .\north.csv .\south.csv
```

The output lists valid stock and one rejected row. Run the command twice to verify stock does not double. A repeated file path replaces that batch. A new file path represents a separate batch.

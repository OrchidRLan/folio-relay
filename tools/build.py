"""Build or verify the offline edition using the Python standard library."""
from io import BytesIO
from pathlib import Path
import sys
from zipfile import ZipFile, ZipInfo

root = Path(__file__).resolve().parent.parent


def read(path):
    return (root / path).read_text(encoding="utf-8")


html = read("index.html").replace('<link rel="stylesheet" href="style.css">',
                                  '<style>\n' + read("style.css") + '</style>')
for file in ["pipeline.js", "app.js"]:
    script = read(file)
    assert "</script" not in script.lower()
    html = html.replace(f'<script src="{file}"></script>', '<script>\n' + script + '</script>')
assert '<script src=' not in html

stream = BytesIO()
entry = ZipInfo("folio-relay.html", (2026, 1, 1, 0, 0, 0))
entry.create_system = 3
entry.external_attr = 0o100644 << 16
with ZipFile(stream, "w") as archive:
    archive.writestr(entry, html.encode())
target = root / "dist" / "folio-relay.zip"
if "--check" in sys.argv:
    if target.read_bytes() != stream.getvalue():
        sys.exit("Offline edition differs. Run python3 tools/build.py.")
else:
    target.parent.mkdir(exist_ok=True)
    target.write_bytes(stream.getvalue())

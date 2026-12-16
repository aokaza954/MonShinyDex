"""Régénérer version.json avant publication des ressources de la PWA."""
from hashlib import sha256
from pathlib import Path
import json
import re

root = Path(__file__).resolve().parent
html = (root / "index.html").read_text(encoding="utf-8")
assets = re.findall(r'(?:src|href)="(\./[^"$]+\.(?:js|css)(?:\?[^"$]*)?)"', html)
paths = ["./index.html", "./profil.html", *assets, "./save-worker.js", "./psd-worker.js",
         "./manifest.webmanifest", "./icon.svg", "./icon-180.png", "./icon-192.png", "./icon-512.png"]
hashes = {path: sha256((root / path.split("?")[0]).read_bytes()).hexdigest() for path in paths}
(root / "version.json").write_text(json.dumps(hashes, indent=2) + "\n", encoding="utf-8")

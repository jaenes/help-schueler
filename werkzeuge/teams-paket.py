#!/usr/bin/env python3
"""Baut das Teams-App-Paket (ZIP) aus config.json – wie bei der Methodenbox.

Aufruf im Projektordner:  python3 werkzeuge/teams-paket.py
Ergebnis: teams/HeLP-Schueler-<version>.zip -> im Teams Admin Center hochladen.
"""
import json
import pathlib
import sys
import zipfile
from urllib.parse import urlparse

wurzel = pathlib.Path(__file__).resolve().parent.parent
cfg = json.loads((wurzel / "config.json").read_text(encoding="utf-8"))

fehlend = [k for k in ("clientId", "webUrl") if not cfg.get(k) or cfg[k].startswith("<")]
if fehlend:
    sys.exit(f"Bitte zuerst in config.json ausfüllen: {', '.join(fehlend)}")

web = cfg["webUrl"] if cfg["webUrl"].endswith("/") else cfg["webUrl"] + "/"
werte = {
    "VERSION": cfg["teams"]["version"],
    "APP_ID": cfg["teams"]["appId"],
    "NAME": cfg["teams"]["name"],
    "NAME_LANG": cfg["teams"]["nameLang"],
    "WEB_URL": web,
    "HOST": urlparse(web).netloc,
    "CLIENT_ID": cfg["clientId"],
}
manifest = (wurzel / "teams" / "manifest.vorlage.json").read_text(encoding="utf-8")
for k, v in werte.items():
    manifest = manifest.replace("{{" + k + "}}", v)
json.loads(manifest)  # bricht ab, falls die Vorlage kaputt ist

ziel = wurzel / "teams" / f"HeLP-Schueler-{werte['VERSION']}.zip"
with zipfile.ZipFile(ziel, "w", zipfile.ZIP_DEFLATED) as z:
    z.writestr("manifest.json", manifest)
    z.write(wurzel / "teams" / "color.png", "color.png")
    z.write(wurzel / "teams" / "outline.png", "outline.png")
print(f"Fertig: {ziel.relative_to(wurzel)}")

import io
import json
import os
import sys
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data" / "plugins.json"
OUT = ROOT / "assets" / "plugin-icons"
BASE = "https://plugins.jetbrains.com"

def get(url):
    request = urllib.request.Request(
        url,
        headers={"User-Agent": "Mozilla/5.0 (compatible; eltonsandre.github.io/1.0)", "Accept": "*/*"},
    )
    with urllib.request.urlopen(request, timeout=45) as response:
        return response.read()

def icon_from_archive(payload):
    archive = zipfile.ZipFile(io.BytesIO(payload))
    preferred = ("META-INF/pluginIcon.svg", "META-INF/pluginIcon.png",
                 "META-INF/pluginIcon_dark.svg", "META-INF/pluginIcon_dark.png")
    # Some distributions put the icon directly in the outer ZIP.
    for wanted in preferred:
        for name in archive.namelist():
            if name.endswith(wanted):
                return wanted.rsplit(".", 1)[-1], archive.read(name)

    # Marketplace plugin ZIPs commonly contain one or more JARs with the icon.
    for name in archive.namelist():
        if not name.lower().endswith(".jar"):
            continue
        try:
            jar = zipfile.ZipFile(io.BytesIO(archive.read(name)))
            for wanted in preferred:
                if wanted in jar.namelist():
                    return wanted.rsplit(".", 1)[-1], jar.read(wanted)
        except (zipfile.BadZipFile, KeyError):
            continue
    return None

def main():
    plugins = json.loads(DATA.read_text(encoding="utf-8"))
    OUT.mkdir(parents=True, exist_ok=True)
    success = 0
    for plugin in plugins:
        plugin_id = plugin["id"]
        try:
            updates_data = json.loads(get(f"{BASE}/api/plugins/{plugin_id}/updates?size=1&page=0"))
            if isinstance(updates_data, dict):
                updates = updates_data.get("content") or updates_data.get("updates") or []
            else:
                updates = updates_data
            if not updates:
                raise RuntimeError("Marketplace não retornou uma versão publicada")
            update_id = updates[0].get("id")
            if not update_id:
                raise RuntimeError("ID da versão não encontrado")
            package = get(f"{BASE}/plugin/download?updateId={update_id}")
            found = icon_from_archive(package)
            if not found:
                raise RuntimeError("Ícone não encontrado no pacote")
            extension, content = found
            target = OUT / f"{plugin_id}.{extension}"
            target.write_bytes(content)
            plugin["icon"] = f"./assets/plugin-icons/{plugin_id}.{extension}"
            success += 1
            print(f"[OK] {plugin_id}: ícone extraído ({extension})")
        except Exception as error:
            current = plugin.get("icon", "")
            if current.startswith("./assets/plugin-icons/") and not (ROOT / current[2:]).exists():
                plugin["icon"] = f"https://plugins.jetbrains.com/api/icon?pluginId={plugin_id}"
            print(f"[WARN] {plugin_id}: mantendo ícone anterior: {error}", file=sys.stderr)

    DATA.write_text(json.dumps(plugins, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Ícones extraídos: {success}/{len(plugins)}")

if __name__ == "__main__":
    main()

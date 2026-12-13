import plistlib
import re
import sys
import zipfile

path, mode = sys.argv[1:]
with zipfile.ZipFile(path) as ipa:
    names = [n for n in ipa.namelist() if re.fullmatch(r"Payload/[^/]+\.app/Info\.plist", n)]
    if len(names) != 1:
        raise SystemExit("Expected one main application")
    info = plistlib.loads(ipa.read(names[0]))
if info.get("CFBundleIdentifier") != "com.burbn.instagram":
    raise SystemExit("Expected Instagram bundle ID")
version = info.get("CFBundleShortVersionString", "")
if not re.fullmatch(r"\d+(?:\.\d+){1,3}", version):
    raise SystemExit("Invalid version")
if mode == "stable" and version != "418.2.0":
    raise SystemExit("Stable requires Instagram 418.2.0")
if mode == "experimental" and tuple(map(int, version.split("."))) <= (418, 2, 0):
    raise SystemExit("Experimental requires a version newer than 418.2.0")
if mode not in ("stable", "experimental"):
    raise SystemExit("Invalid mode")
print(f"IG_VERSION={version}")

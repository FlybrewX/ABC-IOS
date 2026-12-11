"""Capture genuine iOS Simulator UI on an EAS macOS worker.

This is separate capture tooling. It does not modify local app configuration,
production signing, bundle IDs, build numbers, or App Store release settings.
"""
from __future__ import annotations

import hashlib
import json
import os
import shutil
import struct
import subprocess
import sys
import tarfile
import tempfile
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path.cwd()
OUT = ROOT / ".native-store-captures"
OUT.mkdir(exist_ok=True)
BUNDLE = "com.abctouchandmove.app"

def run(args, *, log_name=None, timeout=1800, capture=False, env=None):
    print("+ " + " ".join(str(a) for a in args), flush=True)
    log_path = OUT / log_name if log_name else None
    if log_path:
        with log_path.open("w", encoding="utf-8") as log:
            result = subprocess.run(args, cwd=ROOT, env=env, text=True,
                                    stdout=log, stderr=subprocess.STDOUT, timeout=timeout)
        if result.returncode:
            print(log_path.read_text(encoding="utf-8", errors="replace")[-18000:], flush=True)
            raise RuntimeError(f"{args[0]} failed ({result.returncode}); see {log_name}")
        return ""
    result = subprocess.run(args, cwd=ROOT, env=env, text=True, capture_output=capture,
                            timeout=timeout)
    if result.returncode:
        if capture:
            print((result.stdout or "") + (result.stderr or ""), flush=True)
        raise RuntimeError(f"{args[0]} failed ({result.returncode})")
    return result.stdout if capture else ""

def write_json(path, value):
    path.write_text(json.dumps(value, indent=2) + "\n", encoding="utf-8")

def png_display_geometry(data):
    """Honor the PNG eXIf orientation written by Maestro's iOS driver."""
    assert data[:8] == b"\x89PNG\r\n\x1a\n"
    encoded = struct.unpack(">II", data[16:24])
    orientation, offset = 1, 8
    while offset + 12 <= len(data):
        length = struct.unpack(">I", data[offset:offset + 4])[0]
        kind = data[offset + 4:offset + 8]
        if kind == b"eXIf":
            tiff = data[offset + 8:offset + 8 + length]
            if tiff.startswith(b"Exif\x00\x00"):
                tiff = tiff[6:]
            endian = "<" if tiff[:2] == b"II" else ">"
            directory = struct.unpack(endian + "I", tiff[4:8])[0]
            count = struct.unpack(endian + "H", tiff[directory:directory + 2])[0]
            for index in range(count):
                entry = directory + 2 + index * 12
                if struct.unpack(endian + "H", tiff[entry:entry + 2])[0] == 274:
                    orientation = struct.unpack(endian + "H", tiff[entry + 8:entry + 10])[0]
                    break
            break
        offset += length + 12
    display = encoded[::-1] if orientation in (5, 6, 7, 8) else encoded
    return encoded, display, orientation

def source_hashes():
    files = [ROOT / "App.tsx", ROOT / "app.json", ROOT / "eas.json", ROOT / "package.json",
             ROOT / "package-lock.json", ROOT / "index.js"]
    files += sorted((ROOT / "src").rglob("*"))
    files += sorted((ROOT / "assets").rglob("*"))
    return {str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest()
            for p in files if p.is_file()}

def prepare_devices():
    inventory = json.loads(run(["xcrun", "simctl", "list", "--json"], capture=True))
    write_json(OUT / "Simulator_Inventory.json", inventory)
    runtimes = [r for r in inventory["runtimes"]
                if r.get("isAvailable") and ".iOS-" in r["identifier"]]
    runtimes.sort(key=lambda r: tuple(int(n) for n in r["version"].split(".")), reverse=True)
    if not runtimes:
        raise RuntimeError("No available iOS Simulator runtime.")
    for family, preferred in (
            ("iphone", ["iPhone 15 Pro Max", "iPhone 16 Plus", "iPhone 17 Pro Max", "iPhone 16 Pro Max"]),
            ("ipad", ["iPad Pro 13-inch (M4)", "iPad Pro 13-inch (M5)", "iPad Pro (12.9-inch) (6th generation)"])):
        candidates = [d for name in preferred for d in inventory["devicetypes"] if d["name"] == name]
        fallback_prefixes = ("iPhone 17 Pro Max", "iPhone 16 Plus", "iPhone 16 Pro Max", "iPhone 15 Pro Max") if family == "iphone" else ("iPad Pro 13-inch", "iPad Pro (12.9-inch)")
        candidates += [d for d in inventory["devicetypes"]
                       if d not in candidates and d["name"].startswith(fallback_prefixes)]
        # Let simctl verify compatibility rather than assuming every listed type
        # works with the newest runtime. Its error text is retained on failure.
        selected = None
        for device in candidates:
            for runtime in runtimes:
                try:
                    udid = run(["xcrun", "simctl", "create", f"ABC-store-{family}",
                                device["identifier"], runtime["identifier"]], capture=True).strip()
                except RuntimeError:
                    continue
                selected = {"udid": udid, "device": device["name"], "runtime": runtime}
                break
            if selected:
                break
        if not selected:
            raise RuntimeError(f"No compatible {family} simulator; see Simulator_Inventory.json and command diagnostics.")
        write_json(OUT / f"{family}_Device.json", selected)
        print(f"Prepared {selected['device']} / iOS {selected['runtime']['version']}", flush=True)

def build():
    if sys.platform != "darwin":
        raise RuntimeError("Native capture build requires the EAS macOS worker.")
    config = json.loads((ROOT / "app.json").read_text())["expo"]
    assert config["ios"]["bundleIdentifier"] == BUNDLE
    assert config["version"] == "1.3.0"
    original_eas = (ROOT / "eas.json").read_bytes()
    write_json(OUT / "Build_Input_Provenance.json", {
        "capturedAtUTC": datetime.now(timezone.utc).isoformat(),
        "version": config["version"], "buildNumber": config["ios"]["buildNumber"],
        "bundleIdentifier": BUNDLE, "renderer": "Native iOS Simulator / Release",
        "codeSigning": "Disabled for simulator only; production settings untouched",
        "sourceHashesBeforePrebuild": source_hashes(),
    })
    run(["npx", "expo", "prebuild", "--platform", "ios", "--no-install"],
        log_name="prebuild.log", timeout=900)
    run(["pod", "install", "--project-directory=ios"], log_name="pods.log", timeout=1200)
    workspaces = [p for p in (ROOT / "ios").glob("*.xcworkspace") if p.stem != "Pods"]
    if len(workspaces) != 1:
        raise RuntimeError(f"Expected one app workspace: {workspaces}")
    workspace = workspaces[0]
    derived = Path(tempfile.mkdtemp(prefix="abc-native-simulator-"))
    run(["xcodebuild", "-workspace", str(workspace), "-scheme", workspace.stem,
         "-configuration", "Release", "-sdk", "iphonesimulator",
         "-destination", "generic/platform=iOS Simulator",
         "-derivedDataPath", str(derived), "CODE_SIGNING_ALLOWED=NO"],
        log_name="xcodebuild.log", timeout=2100)
    apps = list((derived / "Build" / "Products" / "Release-iphonesimulator").glob("*.app"))
    if len(apps) != 1:
        raise RuntimeError(f"Expected one simulator app: {apps}")
    (OUT / "app-path.txt").write_text(str(apps[0]), encoding="utf-8")
    # Preserve this unsigned simulator build so capture-only retries need no rebuild.
    with tarfile.open(OUT / "SimulatorApp.tar.gz", "w:gz") as archive:
        archive.add(apps[0], arcname=apps[0].name)
    assert (ROOT / "eas.json").read_bytes() == original_eas
    after = json.loads((ROOT / "app.json").read_text())["expo"]
    assert after["ios"]["bundleIdentifier"] == BUNDLE and after["version"] == "1.3.0"
    print(f"Native simulator Release build ready: {apps[0]}", flush=True)

def restore(run_id):
    status = json.loads(run(["npx", "--yes", "eas-cli@27.1.0", "workflow:view", run_id,
                             "--json", "--non-interactive"], capture=True, timeout=240))
    artifacts = [a for job in status["jobs"] for a in job.get("artifacts", [])
                 if a["name"] == "Native App Store screenshots"]
    assert len(artifacts) == 1
    archive_path = Path(tempfile.mkdtemp(prefix="abc-native-restore-")) / "artifacts.tar.gz"
    request = urllib.request.Request(artifacts[0]["downloadUrl"], headers={"User-Agent": "EAS-artifact-verification"})
    with urllib.request.urlopen(request, timeout=120) as response, archive_path.open("wb") as target:
        shutil.copyfileobj(response, target)
    with tarfile.open(archive_path) as archive:
        provenance_member = next(m for m in archive.getmembers() if m.name.endswith("Build_Input_Provenance.json"))
        provenance = json.load(archive.extractfile(provenance_member))
        current = source_hashes()
        assert current == provenance["sourceHashesBeforePrebuild"], "Cached app source differs; run a fresh build workflow."
        write_json(OUT / "Build_Input_Provenance.json", provenance)
        app_member = next(m for m in archive.getmembers() if m.name.endswith("SimulatorApp.tar.gz"))
        with archive.extractfile(app_member) as source, (OUT / "SimulatorApp.tar.gz").open("wb") as target:
            shutil.copyfileobj(source, target)
    derived = Path(tempfile.mkdtemp(prefix="abc-native-app-")).resolve()
    with tarfile.open(OUT / "SimulatorApp.tar.gz") as archive:
        for member in archive.getmembers():
            destination = (derived / member.name).resolve()
            assert derived == destination or derived in destination.parents
            if member.issym() or member.islnk():
                link = (destination.parent / member.linkname).resolve()
                assert derived == link or derived in link.parents
        archive.extractall(derived)
    apps = list(derived.glob("*.app"))
    assert len(apps) == 1
    (OUT / "app-path.txt").write_text(str(apps[0]), encoding="utf-8")
    print("Restored unsigned Simulator app; all original cloud source hashes match current source.", flush=True)

def capture(family):
    assert family in ("iphone", "ipad")
    app = Path((OUT / "app-path.txt").read_text(encoding="utf-8"))
    assert app.is_dir()
    maestro = shutil.which("maestro")
    if not maestro:
        candidate = Path.home() / ".maestro" / "bin" / "maestro"
        if candidate.exists():
            maestro = str(candidate)
    if not maestro:
        raise RuntimeError("Maestro is not installed on the selected EAS image.")
    selected = json.loads((OUT / f"{family}_Device.json").read_text())
    udid, wanted, runtime = selected["udid"], selected["device"], selected["runtime"]
    try:
        run(["xcrun", "simctl", "boot", udid], timeout=120)
        run(["xcrun", "simctl", "bootstatus", udid, "-b"], timeout=300)
        run(["xcrun", "simctl", "ui", udid, "appearance", "light"], timeout=60)
        run(["xcrun", "simctl", "install", udid, str(app)], timeout=180)
        captures = OUT / "captures"
        captures.mkdir(exist_ok=True)
        report = OUT / f"maestro-{family}"
        env = os.environ.copy()
        env["MAESTRO_DRIVER_STARTUP_TIMEOUT"] = "180000"
        try:
            run([maestro, "--device", udid, "test", "--debug-output", str(report),
                 "--test-output-dir", str(captures),
                 "-e", f"OUT_DIR={captures}", "-e", f"FAMILY={family}",
                 str(ROOT / ".eas" / "captures" / "capture-flow.yml")],
                log_name=f"maestro-{family}.log", timeout=1200, env=env)
        except Exception:
            subprocess.run(["xcrun", "simctl", "io", udid, "screenshot", str(OUT / f"{family}_failure.png")], timeout=30)
            raise
        finally:
            if report.exists():
                shutil.make_archive(str(OUT / f"maestro-{family}-diagnostics"), "zip", report)
        images = sorted(captures.rglob(f"{family}_[0-9][0-9]_*.png"))
        if len(images) != 6:
            raise RuntimeError(f"Expected six native {family} images, found {len(images)}.")
        for image in images:
            if image.parent != captures:
                shutil.copy2(image, captures / image.name)
        images = sorted(captures.glob(f"{family}_[0-9][0-9]_*.png"))
        records = []
        for image in images:
            data = image.read_bytes()
            assert data[:8] == b"\x89PNG\r\n\x1a\n"
            encoded, display, orientation = png_display_geometry(data)
            if display[0] <= display[1] or display[1] < 1200:
                raise RuntimeError(f"Expected a full-resolution landscape native screenshot: {image.name}: {display}")
            records.append({"file": image.name, "pixels": list(encoded), "displayPixels": list(display),
                            "exifOrientation": orientation, "sha256": hashlib.sha256(data).hexdigest()})
        write_json(OUT / f"{family}_Capture_Environment.json", {
            "capturedAtUTC": datetime.now(timezone.utc).isoformat(),
            "renderer": "Native iOS Simulator / Release build", "version": "1.3.0",
            "device": wanted, "runtime": runtime["version"], "family": family,
            "interactions": "Normal app navigation; real Bingo sound toggle; Color Closet first choosing step; two correct Bingo taps.",
            "images": records,
        })
        print(f"Six verified native {family} captures are ready.", flush=True)
    finally:
        subprocess.run(["xcrun", "simctl", "shutdown", udid], capture_output=True, text=True)

if __name__ == "__main__":
    if len(sys.argv) == 2 and sys.argv[1] == "prepare":
        prepare_devices()
    elif len(sys.argv) == 2 and sys.argv[1] == "build":
        build()
    elif len(sys.argv) == 3 and sys.argv[1] == "restore":
        restore(sys.argv[2])
    elif len(sys.argv) == 3 and sys.argv[1] == "capture":
        capture(sys.argv[2])
    else:
        raise SystemExit("Usage: native_store_capture.py prepare | build | capture iphone | capture ipad")

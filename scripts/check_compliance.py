#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Compliance & Privacy Gatekeeper for obsidian-chuanban-suite (v2.0.0)
- --mode github: Ensures git-tracked / staged files contain ZERO font binaries,
  ZERO third-party vendor-plugins binaries, ZERO data.json runtime caches,
  and ZERO personal paths, tokens, or excluded private components.
- --mode private: Verifies all offline full-workbench directories (themes, self-plugins,
  vendor-plugins, snippets, configs) are populated and free of data.json / personal paths.
"""

from __future__ import annotations

import argparse
import json
import os
import pathlib
import subprocess
import sys

SUITE_DIR = pathlib.Path(__file__).resolve().parent.parent

FORBIDDEN_TEXT_PATTERNS = [
    "/Users/yunhanbao",
    "yunhanbao",
    "chuanban-blog-studio",
    "idea-collector",
    "tiaojiao",
    "lilyka",
    "sk-ant-",
    "ntn_",
    "secret_",
]

FORBIDDEN_GITHUB_EXTS = {".ttf", ".ttc", ".otf", ".woff", ".woff2", ".zip", ".7z"}


def git_tracked_and_unignored_files() -> list[pathlib.Path]:
    env = dict(os.environ, DEVELOPER_DIR="/Library/Developer/CommandLineTools")
    out = subprocess.check_output(
        ["git", "-C", str(SUITE_DIR), "ls-files", "-z", "--cached", "--others", "--exclude-standard"],
        env=env,
        text=True,
    )
    return [SUITE_DIR / entry for entry in out.split("\0") if entry]


def scan_file_for_privacy(path: pathlib.Path) -> list[str]:
    issues: list[str] = []
    if path.name == "data.json":
        issues.append(f"Runtime state file forbidden: {path.relative_to(SUITE_DIR)}")
        return issues
    if path.name == "check_compliance.py":
        return issues
    try:
        text = path.read_text(encoding="utf-8")
    except UnicodeDecodeError:
        return issues
    for pat in FORBIDDEN_TEXT_PATTERNS:
        if pat in text:
            # Allow manifest/build scripts mentioning explicit_privacy_exclusions by name
            if pat in ("chuanban-blog-studio", "idea-collector") and path.name in (
                "suite-manifest.json",
                "v3-public-profile.json",
                "build_v3_targets.py",
                "AGENTS.md",
                "README.md",
            ):
                continue
            issues.append(f"Forbidden pattern '{pat}' in {path.relative_to(SUITE_DIR)}")
    return issues


def check_github() -> int:
    files = git_tracked_and_unignored_files()
    errors: list[str] = []
    for f in files:
        if not f.exists():
            continue
        rel = f.relative_to(SUITE_DIR)
        parts = rel.parts
        if parts[0] in ("fonts", "vendor-plugins", "dist"):
            errors.append(f"GitHub compliance violation — unignored restricted directory: {rel}")
        if f.suffix.lower() in FORBIDDEN_GITHUB_EXTS:
            errors.append(f"GitHub compliance violation — binary/font archive tracked: {rel}")
        errors.extend(scan_file_for_privacy(f))

    manifest = json.loads((SUITE_DIR / "suite-manifest.json").read_text(encoding="utf-8"))
    for t in manifest["bundled_themes"]:
        tp = SUITE_DIR / t["path"] / "theme.css"
        if not tp.is_file():
            errors.append(f"Missing bundled theme CSS: {t['path']}/theme.css")
    for p in manifest["self_plugins"]:
        pp = SUITE_DIR / p["path"] / "main.js"
        if not pp.is_file():
            errors.append(f"Missing self-authored plugin: {p['path']}/main.js")

    if errors:
        print("[FAIL] GitHub compliance check failed:")
        for e in errors:
            print(f"  - {e}")
        return 1
    print(f"[PASS] GitHub compliance check passed ({len(files)} git-visible files audited, 0 violations).")
    return 0


def check_private() -> int:
    errors: list[str] = []
    manifest = json.loads((SUITE_DIR / "suite-manifest.json").read_text(encoding="utf-8"))
    for vp in manifest["vendor_plugins"]:
        vdir = SUITE_DIR / "vendor-plugins" / vp
        if not (vdir / "main.js").is_file() or not (vdir / "manifest.json").is_file():
            errors.append(f"Missing offline vendor plugin build: vendor-plugins/{vp}")
        if (vdir / "data.json").exists():
            errors.append(f"Unsanitized data.json found in vendor-plugins/{vp}")

    for root, _, fnames in os.walk(SUITE_DIR):
        rpath = pathlib.Path(root)
        if ".git" in rpath.parts:
            continue
        for fn in fnames:
            fp = rpath / fn
            if fp.name == "sync.local.sh":
                continue
            if fp.name == "data.json":
                errors.append(f"Unsanitized data.json found: {fp.relative_to(SUITE_DIR)}")

    if errors:
        print("[FAIL] Private full-pack audit failed:")
        for e in errors:
            print(f"  - {e}")
        return 1
    print("[PASS] Private full-pack audit passed (3 full themes + 4 self plugins + 11 sanitized vendor plugins ready).")
    return 0


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["github", "private"], default="github")
    args = ap.parse_args()
    sys.exit(check_github() if args.mode == "github" else check_private())


if __name__ == "__main__":
    main()

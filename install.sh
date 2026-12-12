#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# obsidian-chuanban-suite (v2.0.0) — POSIX Installer Wrapper & Fallback
# Prefers install_auto.py for automatic font pull & non-destructive JSON merging.
# ==============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
GDRIVE_FONT_URL="https://drive.google.com/drive/folders/1NX92SgVUqtSjWg6bt6sIJXy-cn7J_boC"

if command -v python3 >/dev/null 2>&1; then
  if [ "$(uname -s)" != "Darwin" ] || xcode-select -p >/dev/null 2>&1 || [ "$(command -v python3)" != "/usr/bin/python3" ]; then
    exec python3 "$SCRIPT_DIR/install_auto.py" "$@"
  fi
fi

if [ $# -lt 1 ]; then
  echo "Usage: ./install.sh <path-to-obsidian-vault>"
  exit 1
fi

VAULT_PATH="$1"
if [ ! -d "$VAULT_PATH/.obsidian" ]; then
  echo "[ERROR] '$VAULT_PATH/.obsidian' not found. Please specify a valid Obsidian vault root."
  exit 1
fi

if [ "$(uname -s)" = "Darwin" ]; then
  FONT_DEST="$HOME/Library/Fonts"
else
  FONT_DEST="$HOME/.local/share/fonts"
fi
mkdir -p "$FONT_DEST"

if [ -d "$SCRIPT_DIR/fonts" ] && ls "$SCRIPT_DIR/fonts/"*.ttf >/dev/null 2>&1; then
  cp -f "$SCRIPT_DIR/fonts/"*.ttf "$FONT_DEST/"
  echo "[OK] Installed bundled offline fonts -> $FONT_DEST"
fi

# 1. Deploy all 3 Full-Edition Themes
for TID in Notion-HC chuanban-green chuanban; do
  mkdir -p "$VAULT_PATH/.obsidian/themes/$TID"
  cp -f "$SCRIPT_DIR/themes/$TID/theme.css" "$VAULT_PATH/.obsidian/themes/$TID/theme.css"
  cp -f "$SCRIPT_DIR/themes/$TID/manifest.json" "$VAULT_PATH/.obsidian/themes/$TID/manifest.json"
done
echo "[OK] Installed 3 full-edition themes -> $VAULT_PATH/.obsidian/themes/"

# 2. Deploy 4 Self-Authored Plugins
for PID in chuanban-preset-switcher chuanban-hover-delay chuanban-view-mode-bar chuanban-cn-word-count; do
  mkdir -p "$VAULT_PATH/.obsidian/plugins/$PID"
  for F in main.js manifest.json styles.css; do
    if [ -f "$SCRIPT_DIR/plugins/$PID/$F" ]; then
      cp -f "$SCRIPT_DIR/plugins/$PID/$F" "$VAULT_PATH/.obsidian/plugins/$PID/$F"
    fi
  done
done
echo "[OK] Installed 4 self-authored plugins -> $VAULT_PATH/.obsidian/plugins/"

# 3. Deploy Companion Snippets
mkdir -p "$VAULT_PATH/.obsidian/snippets"
cp -f "$SCRIPT_DIR/snippets/"*.css "$VAULT_PATH/.obsidian/snippets/"
echo "[OK] Installed companion CSS snippets -> $VAULT_PATH/.obsidian/snippets/"

echo "[SUCCESS] Core workbench assets deployed. Run with Python 3 (install_auto.py) to auto-merge JSON settings."

#!/usr/bin/env bash
# One-line macOS / Linux installer for SlashDeck (agy-slash-deck)
# Usage: curl -fsSL https://raw.githubusercontent.com/1pzd/agy-slash-deck/main/scripts/install.sh | bash

set -euo pipefail

REPO="1pzd/agy-slash-deck"
PLUGINS_DIR="${HOME}/.gemini/config/plugins"
TARGET_DIR="${PLUGINS_DIR}/agy-slash-deck"
TMP_DIR="$(mktemp -d)"

cleanup() {
  rm -rf "${TMP_DIR}"
}
trap cleanup EXIT

mkdir -p "${PLUGINS_DIR}" "${TARGET_DIR}"

ZIP_PATH="${TMP_DIR}/slashdeck.zip"
RELEASE_URL="https://github.com/${REPO}/releases/latest/download/agy-slash-deck-plugin.zip"
FALLBACK_URL="https://github.com/${REPO}/archive/refs/heads/main.zip"

echo "[SlashDeck] Downloading package..."
if ! curl -fsSL "${RELEASE_URL}" -o "${ZIP_PATH}"; then
  echo "[SlashDeck] Release asset not found, falling back to main branch archive..."
  curl -fsSL "${FALLBACK_URL}" -o "${ZIP_PATH}"
fi

EXTRACT_DIR="${TMP_DIR}/extract"
mkdir -p "${EXTRACT_DIR}"
unzip -q "${ZIP_PATH}" -d "${EXTRACT_DIR}"

PLUGIN_JSON="$(find "${EXTRACT_DIR}" -maxdepth 3 -name 'plugin.json' | head -n 1)"
if [ -z "${PLUGIN_JSON}" ]; then
  echo "[SlashDeck] Error: plugin.json not found in archive." >&2
  exit 1
fi

SOURCE_ROOT="$(dirname "${PLUGIN_JSON}")"
cp -R "${SOURCE_ROOT}/." "${TARGET_DIR}/"

echo "[SlashDeck] Installed successfully to: ${TARGET_DIR}"
echo "[SlashDeck] Enable or reload SlashDeck in Antigravity -> Customizations -> Plugins."

#!/usr/bin/env bash
# DeepDesk Files installer for Ubuntu / Debian Linux
#
# Usage:
#   1) Quick standalone Ubuntu app launcher (no build required):
#      curl -fsSL https://ais-pre-fskkpnpveqmxtircililhn-189942730738.asia-southeast1.run.app/install.sh | bash
#
#   2) Native Tauri .deb / .AppImage from GitHub Releases:
#      curl -fsSL https://raw.githubusercontent.com/OWNER/REPO/main/install.sh | bash -s -- OWNER/REPO
#
set -euo pipefail

APP_NAME="DeepDesk Files"
APP_SLUG="deepdesk-files"
APP_URL="${DEEPDESK_APP_URL:-https://ais-pre-fskkpnpveqmxtircililhn-189942730738.asia-southeast1.run.app}"
GITHUB_REPO="${1:-${DEEPDESK_REPO:-}}"

if [[ "$(uname -s)" != "Linux" ]]; then
  echo "Error: This installer is intended for Linux (Ubuntu/Debian)." >&2
  exit 1
fi

TMPDIR="$(mktemp -d)"
trap 'rm -rf "$TMPDIR"' EXIT

install_from_github_release() {
  local repo="$1"
  if [[ ! "$repo" =~ ^[A-Za-z0-9._-]+/[A-Za-z0-9._-]+$ ]]; then
    echo "Error: Invalid GitHub repository format '$repo'. Expected OWNER/REPO." >&2
    exit 1
  fi

  local api_url="https://api.github.com/repos/${repo}/releases/latest"
  echo "Checking latest GitHub Release for ${repo}..."

  local release_json
  release_json="$(curl -fsSL -H "Accept: application/vnd.github+json" "$api_url")" || {
    echo "Error: Could not fetch latest release from ${api_url}." >&2
    echo "Make sure you have published a release (e.g. git tag v0.1.0 && git push origin v0.1.0)." >&2
    exit 1
  }

  local deb_url appimage_url
  deb_url="$(printf '%s' "$release_json" | python3 -c '
import json, sys
data = json.load(sys.stdin)
for a in data.get("assets", []):
    name = a.get("name", "")
    if name.endswith(".deb"):
        print(a.get("browser_download_url", ""))
        break
' 2>/dev/null || true)"

  appimage_url="$(printf '%s' "$release_json" | python3 -c '
import json, sys
data = json.load(sys.stdin)
for a in data.get("assets", []):
    name = a.get("name", "")
    if name.endswith(".AppImage"):
        print(a.get("browser_download_url", ""))
        break
' 2>/dev/null || true)"

  if [[ -n "$deb_url" ]]; then
    local deb_path="${TMPDIR}/${APP_SLUG}.deb"
    echo "Downloading native Debian package..."
    curl -fsSL "$deb_url" -o "$deb_path"
    if [[ ! -s "$deb_path" ]]; then
      echo "Error: Downloaded .deb package is empty." >&2
      exit 1
    fi
    echo "Installing ${APP_NAME} via apt (may prompt for sudo password)..."
    sudo apt-get update -qq
    sudo apt-get install -y "$deb_path"
    echo ""
    echo "${APP_NAME} installed! Launch it from your Ubuntu app menu or run: deepdesk-files"
    exit 0
  fi

  if [[ -n "$appimage_url" ]]; then
    local bin_dir="${HOME}/.local/bin"
    local icon_dir="${HOME}/.local/share/icons/hicolor/512x512/apps"
    local apps_dir="${HOME}/.local/share/applications"
    local appimage_path="${bin_dir}/${APP_SLUG}.AppImage"

    mkdir -p "$bin_dir" "$icon_dir" "$apps_dir"
    echo "Downloading AppImage..."
    curl -fsSL "$appimage_url" -o "$appimage_path"
    if [[ ! -s "$appimage_path" ]]; then
      echo "Error: Downloaded AppImage is empty." >&2
      exit 1
    fi
    chmod +x "$appimage_path"

    curl -fsSL "${APP_URL}/pwa-512x512.png" -o "${icon_dir}/${APP_SLUG}.png" || true

    cat > "${apps_dir}/${APP_SLUG}.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=${APP_NAME}
Comment=Dark, wallpaper-adaptive file manager
Exec=${appimage_path}
Icon=${icon_dir}/${APP_SLUG}.png
Terminal=false
Categories=System;FileManager;Utility;
StartupNotify=true
EOF

    update-desktop-database "$apps_dir" >/dev/null 2>&1 || true
    echo ""
    echo "${APP_NAME} AppImage installed to ${appimage_path}"
    echo "Launch it from your Ubuntu app menu or run: ${appimage_path}"
    exit 0
  fi

  echo "Error: No .deb or .AppImage asset found in the latest release of ${repo}." >&2
  exit 1
}

install_desktop_webapp() {
  local bin_dir="${HOME}/.local/bin"
  local icon_dir="${HOME}/.local/share/icons/hicolor/512x512/apps"
  local apps_dir="${HOME}/.local/share/applications"
  local icon_path="${icon_dir}/${APP_SLUG}.png"
  local launcher_path="${bin_dir}/${APP_SLUG}"
  local desktop_path="${apps_dir}/${APP_SLUG}.desktop"

  mkdir -p "$bin_dir" "$icon_dir" "$apps_dir"

  echo "Downloading ${APP_NAME} icon..."
  curl -fsSL "${APP_URL}/pwa-512x512.png" -o "$icon_path"
  if [[ ! -s "$icon_path" ]]; then
    echo "Error: Failed to download app icon from ${APP_URL}/pwa-512x512.png." >&2
    exit 1
  fi

  cat > "$launcher_path" <<EOF
#!/usr/bin/env bash
set -euo pipefail
URL="${APP_URL}"
for browser in google-chrome chromium chromium-browser brave-browser microsoft-edge; do
  if command -v "\$browser" >/dev/null 2>&1; then
    exec "\$browser" --app="\$URL" --class=DeepDeskFiles "\$@"
  fi
done
exec xdg-open "\$URL"
EOF
  chmod +x "$launcher_path"

  cat > "$desktop_path" <<EOF
[Desktop Entry]
Type=Application
Name=${APP_NAME}
Comment=Dark, wallpaper-adaptive file manager
Exec=${launcher_path}
Icon=${icon_path}
Terminal=false
Categories=System;FileManager;Utility;
StartupWMClass=DeepDeskFiles
StartupNotify=true
EOF

  chmod +x "$desktop_path"
  update-desktop-database "$apps_dir" >/dev/null 2>&1 || true

  echo ""
  echo "${APP_NAME} has been installed to your Ubuntu app menu!"
  echo "  Launcher : ${launcher_path}"
  echo "  Shortcut : ${desktop_path}"
  echo ""
  echo "Run it anytime with: ${launcher_path}"
  echo "(Once you publish a GitHub Release with Tauri .deb/.AppImage, install the native package with:"
  echo "  curl -fsSL ${APP_URL}/install.sh | bash -s -- YOUR_USER/YOUR_REPO)"
}

if [[ -n "$GITHUB_REPO" ]]; then
  install_from_github_release "$GITHUB_REPO"
else
  install_desktop_webapp
fi

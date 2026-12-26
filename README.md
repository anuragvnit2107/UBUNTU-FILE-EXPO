# DeepDesk Files

A dark, wallpaper-adaptive desktop-style file manager UI with a modular filesystem layer (`src/data/mockFilesystem.ts`), read-only Local PC folder browsing, **PWA** installability, an **Ubuntu `curl` installer**, and a **Tauri v2** Linux desktop wrapper built via **GitHub Actions**.

## 1. Install on Ubuntu with One `curl` Command

### Instant desktop launcher (works right now)
```bash
curl -fsSL https://ais-pre-fskkpnpveqmxtircililhn-189942730738.asia-southeast1.run.app/install.sh | bash
```
This installs the icon, launcher (`~/.local/bin/deepdesk-files`), and Ubuntu app menu shortcut so DeepDesk Files opens in its own standalone window.

### Native Tauri `.deb` / `.AppImage` from GitHub Releases
After pushing this repo to GitHub and publishing a release tag (e.g. `git tag v0.1.0 && git push origin v0.1.0`):
```bash
curl -fsSL https://raw.githubusercontent.com/YOUR_USER/YOUR_REPO/main/install.sh | bash -s -- YOUR_USER/YOUR_REPO
```
It automatically downloads the latest `.deb` release (or `.AppImage` fallback) and installs it on Ubuntu.

## 2. Build Linux Installers on GitHub (`.deb` & `.AppImage`)

1. Push this repository to GitHub.
2. Open the **Actions** tab and wait for **Build Linux Installers (.deb & .AppImage)** to finish (runs automatically on pushes to `main`/`master` or manual **Run workflow**).
3. Download **`DeepDesk-Files-Linux-Installers`** containing both `.deb` and `.AppImage`.
   - Ubuntu / Debian: `sudo apt install ./DeepDesk\ Files_*.deb`
   - Any Linux distro: `chmod +x DeepDesk\ Files_*.AppImage && ./DeepDesk\ Files_*.AppImage`

## 3. Quick Install as a PWA (No Build Needed)

Open the app URL in **Chrome**, **Brave**, or **Edge** on Linux and click **Install** in the top bar (or the browser address bar install icon).

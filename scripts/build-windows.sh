#!/usr/bin/env bash
# Builds dist/lawinserver-windows-x64.zip: lawinserver.exe (Node.js with scripts/sea-main.js
# injected as a single executable application) next to the server's files and production
# node_modules. Runs on Linux or macOS with the same Node.js version as the one bundled.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
node_version="${NODE_VERSION:-$(node --version)}"
out="$root/dist/lawinserver"
work="$root/dist/work"

rm -rf "$root/dist"
mkdir -p "$out" "$work"

echo "==> Node.js $node_version for win-x64"
curl -fsSL -o "$work/node.zip" "https://nodejs.org/dist/$node_version/node-$node_version-win-x64.zip"
unzip -q -j "$work/node.zip" "node-$node_version-win-x64/node.exe" -d "$work"
cp "$work/node.exe" "$out/lawinserver.exe"

echo "==> Single executable blob"
cat > "$work/sea-config.json" <<JSON
{
  "main": "$root/scripts/sea-main.js",
  "output": "$work/sea-prep.blob",
  "disableExperimentalSEAWarning": true,
  "useSnapshot": false,
  "useCodeCache": false
}
JSON
node --experimental-sea-config "$work/sea-config.json"
npx --yes postject@1.0.0-alpha.6 "$out/lawinserver.exe" NODE_SEA_BLOB "$work/sea-prep.blob" \
  --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2

echo "==> Server files"
cp -r "$root/index.js" "$root/package.json" "$root/package-lock.json" "$root/LICENSE" "$root/README.md" \
  "$root/src" "$root/Config" "$root/CloudStorage" "$root/profiles" "$root/responses" "$root/public" "$out/"
(cd "$out" && npm ci --omit=dev --no-audit --no-fund --ignore-scripts)

echo "==> Packing"
(cd "$out" && zip -qr "$root/dist/lawinserver-windows-x64.zip" .)
rm -rf "$work"
echo "Built $root/dist/lawinserver-windows-x64.zip ($(du -h "$root/dist/lawinserver-windows-x64.zip" | cut -f1))"

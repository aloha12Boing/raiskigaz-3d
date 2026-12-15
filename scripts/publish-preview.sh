#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
PREVIEW_BASE=/raiskigaz-3d/ pnpm build
rm -rf /srv/preview/raiskigaz-3d
cp -r dist /srv/preview/raiskigaz-3d
echo "preview published to /srv/preview/raiskigaz-3d"

#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p docs/read
cp web/{index.html,style.css,catalog.js,bundled.js,app.js} docs/read/

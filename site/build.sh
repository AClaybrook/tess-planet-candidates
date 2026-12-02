#!/usr/bin/env bash
# Build the survey website into _site/ (for GitHub Pages) from the repository's tables.
#   bash site/build.sh                         -> _site/
#   bash site/build.sh --out /tmp/site         -> another folder
#   bash site/build.sh --website ../website    -> the same pages as standalone HTML for the personal website
# Needs only Python 3 (standard library). Preview: python3 -m http.server -d _site 8000
set -euo pipefail
cd "$(dirname "$0")/.."
python3 site/build.py "$@"

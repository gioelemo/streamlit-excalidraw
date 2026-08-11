#!/usr/bin/env bash
# Fail a commit that changes the component source without rebuilding the bundle.
#
# frontend/build/ is generated but committed, because consumers install this
# package with `pip install git+https://...` and no Node runs on their side.
# That makes staleness invisible: edit index.tsx, commit, and every consumer
# keeps getting the OLD compiled component with no error anywhere. The Python
# API can even advertise a new argument the bundle does not read.
#
# pre-commit only runs this when a watched source file is staged (see `files:`
# in .pre-commit-config.yaml), so it is silent for Python-only or docs-only
# commits.
#
# Genuinely only touched a comment? `git commit --no-verify`.

set -euo pipefail

BUILD_PREFIX="streamlit_excalidraw/frontend/build/"
SOURCE_RE='^streamlit_excalidraw/frontend/(src/|package\.json|vite\.config\.ts|tsconfig\.json)'

# Decide from the staged set, not from the filenames pre-commit passes in.
# `pre-commit run --all-files` -- which is what CI does -- hands every matching
# file to every hook whether or not anything is staged, so keying off the
# arguments would fail every CI run with nothing actually wrong.
staged="$(git diff --cached --name-only)"

staged_source="$(grep -E "${SOURCE_RE}" <<<"${staged}" || true)"
if [[ -z "${staged_source}" ]]; then
    exit 0
fi

if grep -q "^${BUILD_PREFIX}" <<<"${staged}"; then
    exit 0
fi

cat >&2 <<EOF
error: component source changed but ${BUILD_PREFIX} was not rebuilt.

Staged source files:
$(sed 's/^/  /' <<<"${staged_source}")

The compiled bundle is committed on purpose -- consumers pip-install this
package straight from git and never run Node, so a stale build/ ships silently.

Rebuild and stage it:

  cd streamlit_excalidraw/frontend && npm ci && npm run build
  cd ../..
  git add streamlit_excalidraw/frontend/build

Note the bundle filename is content-hashed, so the old asset must be removed:
\`git add -A streamlit_excalidraw/frontend/build\` handles that. The build takes
around 10 minutes.
EOF
exit 1

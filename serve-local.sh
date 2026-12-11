#!/usr/bin/env bash
#
# Local preview server for this Jekyll site.
#
#   Fixed address : http://localhost:4000   (live reload on port 35729)
#   Usage         : ./serve-local.sh               # macOS / Linux / inside WSL
#                   .\serve-local.ps1              # Windows PowerShell (runs this script in WSL)
#                   ./serve-local.sh --port 4001   # optional one-off override
#
# Edit files and the browser refreshes automatically. Stop with Ctrl-C.
# Nothing here touches the live site: production (https://jingweio.github.io/)
# only changes when commits are pushed to `main` on GitHub.

set -euo pipefail

# Always run from the repo root (the dir this script lives in).
cd "$(dirname "${BASH_SOURCE[0]}")"
REPO_DIR="$(pwd)"

PORT=4000
LIVERELOAD_PORT=35729
EXTRA_ARGS=()

# Use the user-space Ruby toolchain (no sudo) if there is no system Ruby. It is
# created once inside WSL/Linux with micromamba from conda-forge:
#   micromamba create -p ~/.local/share/jingweio-ruby -c conda-forge \
#     "ruby=3.2" c-compiler cxx-compiler make pkg-config
JW_RUBY_ENV="${JW_RUBY_ENV:-$HOME/.local/share/jingweio-ruby}"
if ! command -v ruby >/dev/null 2>&1 && [ -x "$JW_RUBY_ENV/bin/ruby" ]; then
  export PATH="$JW_RUBY_ENV/bin:$PATH"
fi

if grep -qi microsoft /proc/version 2>/dev/null && [[ "$REPO_DIR" == /mnt/* ]]; then
  # ---- WSL with the repo on the Windows drive -------------------------------
  # * Linux gems live in the WSL home dir, not in vendor/ on the Windows side.
  # * Bundler works on a private copy of Gemfile/Gemfile.lock, so the tracked
  #   Gemfile.lock (resolved on macOS) is never rewritten with Linux platforms.
  # * Edits made from Windows don't raise inotify events, so poll for changes.
  # * Build into the WSL filesystem: writing ~1.5k files (PDFs, blog/) across
  #   the Windows mount on every rebuild is the slow part.
  DEV_HOME="${XDG_CACHE_HOME:-$HOME/.cache}/jingweio-dev"
  mkdir -p "$DEV_HOME"
  if ! cmp -s Gemfile "$DEV_HOME/Gemfile"; then
    cp Gemfile "$DEV_HOME/Gemfile"
    cp Gemfile.lock "$DEV_HOME/Gemfile.lock"
  fi
  export BUNDLE_GEMFILE="$DEV_HOME/Gemfile"
  export BUNDLE_PATH="$DEV_HOME/bundle"
  EXTRA_ARGS+=(--force_polling --destination "$DEV_HOME/_site")
else
  # ---- macOS / native Linux ------------------------------------------------
  # On Apple Silicon, point pkg-config at Homebrew's libffi so native gems build.
  if command -v brew >/dev/null 2>&1; then
    _libffi="$(brew --prefix libffi 2>/dev/null || true)"
    if [ -n "${_libffi}" ]; then
      export PKG_CONFIG_PATH="${_libffi}/lib/pkgconfig:${PKG_CONFIG_PATH:-}"
    fi
  fi
  # Keep gems isolated inside the project (vendor/ is git-ignored).
  bundle config set --local path 'vendor/bundle' >/dev/null
fi

# Bundler ships with Ruby, but some Linux distros package it separately.
if ! command -v bundle >/dev/null 2>&1; then
  echo ">> Installing Bundler into the user gem dir…"
  gem install --user-install --no-document bundler
  export PATH="$(ruby -e 'print Gem.user_dir')/bin:$PATH"
fi

# Install gems on first run (and after Gemfile changes); fast no-op otherwise.
if ! bundle check >/dev/null 2>&1; then
  echo ">> Installing Ruby gems (first run only)…"
  bundle install
fi

# Skip the GitHub API lookups that the github-pages gem does by default.
export PAGES_REPO_NWO="${PAGES_REPO_NWO:-jingweio/jingweio.github.io}"
export JEKYLL_ENV=development

echo ">> Starting Jekyll at http://localhost:${PORT}  (Ctrl-C to stop)"
echo ">> Live-reload is on: save a file and the browser refreshes automatically."

# --config : layer local dev overrides on top of the production config
# Extra CLI args (e.g. --port 4001) come last, so they override the defaults.
exec bundle exec jekyll serve \
  --config _config.yml,_config.dev.yml \
  --host 127.0.0.1 \
  --port "${PORT}" \
  --livereload \
  --livereload-port "${LIVERELOAD_PORT}" \
  ${EXTRA_ARGS[@]+"${EXTRA_ARGS[@]}"} \
  "$@"

# Local development

Iterate locally on the `update-2026` branch, confirm it looks right, **then** merge to
`main` — only `main` is published to <https://jingweio.github.io/>.

## Start the preview server (fixed port 4000)

**Windows (PowerShell)** — runs Jekyll inside WSL Ubuntu:

```powershell
.\serve-local.ps1
```

**macOS / Linux / inside WSL:**

```bash
./serve-local.sh
```

Then open <http://localhost:4000>. **Live-reload is on** (port 35729) — save any
file and the browser refreshes automatically. Stop with `Ctrl-C`.
A different port is possible for a one-off run: `./serve-local.sh --port 4001`.

### One-time setup

- **Windows / WSL:** install Ruby and a compiler inside WSL Ubuntu (asks for your
  sudo password):

  ```bash
  sudo apt-get install -y ruby-full build-essential zlib1g-dev
  ```

  The script keeps the Linux gems in `~/.cache/jingweio-dev/` inside WSL and works
  on a private copy of `Gemfile.lock`, so the tracked lock file is never rewritten.
  It polls for file changes, because edits made from Windows don't raise inotify
  events inside WSL.
- **macOS:** Ruby + Bundler (gems go into the git-ignored `vendor/bundle/`). On
  Apple Silicon, `brew install libffi` once; the script wires it up.

## How it works

This is a [Jekyll](https://jekyllrb.com/) site using the **remote theme**
[`yaoyao-liu/minimal-light`](https://github.com/yaoyao-liu/minimal-light).
The theme's files are fetched from GitHub at build time; any file you create
locally **overrides** the theme's copy.

| What you edit                         | File / folder                                   |
| ------------------------------------- | ----------------------------------------------- |
| Short bio + section order             | `index.md`                                      |
| Page layout (sidebar, nav, meta tags) | `_layouts/homepage.html`                        |
| Research trajectory + themes          | `_includes/research.html` (curves: `assets/js/trajectory.js`) |
| News (last three years shown)         | `_data/news.yml` (+ `_includes/news.html`)      |
| Publications (newest first per group) | `_data/publications.yml` (+ `_includes/pub_item.html`) |
| Navigation bar                        | `_data/navigation.yml`                          |
| Styles for the sections above         | `assets/css/custom.css`                         |
| Theme styles                          | `_sass/minimal-light.scss`, `assets/css/*.css`  |
| Site settings / SEO                   | `_config.yml`                                   |

Publication PDFs, teaser images and BibTeX files live in `assets/files/`.

> **Do not** add unpublished manuscripts or the internal CV PDF to this
> repository — everything committed here is public.

## Config: production vs. local

- **`_config.yml`** — the real config and the **only** one GitHub Pages reads.
- **`_config.dev.yml`** — local-only overrides layered on top by the serve script
  (localhost URL, analytics disabled). GitHub Pages never reads it.

## Build artifacts (not committed)

`_site/`, `.jekyll-cache/`, `vendor/`, `.bundle/` are git-ignored. GitHub Pages
rebuilds the site from source on every push.

## Shipping to production

1. Verify everything at <http://localhost:4000>.
2. Commit on `update-2026`.
3. Merge `update-2026` → `main` and push. GitHub Pages rebuilds and the changes go
   live at <https://jingweio.github.io/>.

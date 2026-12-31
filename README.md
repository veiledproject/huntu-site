# Huntu's website

The website of Huntu, a VPN that makes a computer's connections
anonymous. It is one page, served at <https://huntu.io/> and built with
[Zola](https://www.getzola.org/).

| Path | What it is |
|------|------------|
| `config.toml` | Zola's settings: the site's address, whether search engines may list it, where the newest release is announced and whether there is one, the address of Huntu's repository and whether it is public, and whether Homebrew has Huntu. |
| `templates/index.html` | The page. |
| `templates/partials/` | Parts of the page: the wordmark, the rune word, the state of the release, the guide to installing, and the policy that keeps the browser from loading anything from another host. |
| `content/_index.md` | The page's entry; it holds no text of its own. |
| `templates/404.html` | The page for an address that does not exist. |
| `templates/sitemap.xml` | The list of pages for search engines, empty until `published` in `config.toml` is `true`. |
| `static/css/page.css` | The styles. |
| `static/js/first.js` | Runs before the page is drawn: marks that scripts run, tells the reader's system, and holds the strokes of the runes. |
| `static/js/page.js` | The switch, the texts that change with it, the drawing of the app's window, and the guide to installing. |
| `static/js/scenes.js` | The two scenes: the valley with its veil, and the three beacons. |
| `static/js/raven.js` | The ravens: the shape of a bird, and how the two fly. |
| `static/img/` | Pictures of the scenes. `still-*` stand in until the first frame is drawn, and `full-*` are for a browser without scripts. |
| `static/film/` | Short loops of the opening, for a browser without 3D graphics. |
| `static/fonts/` | Space Grotesk and JetBrains Mono, cut down to Latin and the weights the page uses, each with its licence. |
| `static/` | Also holds the icons, the web manifest and the image a shared link shows. Zola copies everything here as it is. |
| `checks/pages/` | The checks of the built site, and `rules.json`, which says what they need to know of this site. |
| `checks/source/` | The checks of the Markdown files and of what is pinned. |
| `.github/workflows/pages.yml` | Builds, checks and deploys the site with GitHub Actions. |
| `.github/zola/Dockerfile` | The Zola release the site is built with: its official image, pinned by digest. |
| `.github/dependabot.yml` | Proposes updates of the pinned actions and the Zola image each week, a week after their release. |
| `LICENSE-MIT`, `MAINTAINERS.md` | The licence of the site, and who maintains it. |

In the names of pictures and films, `a` is the valley and `c` the beacons,
`0` is with Huntu off and `1` with it on, and `-n` is for a narrow window.

## How the page is built

`zola build` writes the site to `public/`, which is never committed.

- **One switch changes the page.** It turns the drawing of Huntu on and
  off, and with it the colours, the scenes and what the page says others
  see. It is a demonstration and changes nothing on the reader's computer.
- **Two colours carry meaning.** Ember marks the reader and what they can
  do. Cyan means that Huntu is on.
- **The scenes are drawn live** by the scripts here, with WebGL 2 and no
  library. Where frames come slowly the picture gets coarser, and then
  stands still. Without WebGL a film plays instead.
- **The switch and the words don't need the scenes.** `page.js` starts the
  scenes last, so the page works if they fail.
- **Styles and scripts carry a hash of their content** in their address,
  so a browser never pairs a new page with an old copy of them.
- **The version comes from Huntu's release notice**, the signed file at
  `packages.veiledproject.org` that Huntu's updater reads too. The page
  shows "Unreleased" until there is one, and the version from then on, with
  one for each system where they differ. The build does not check the
  signature. A notice of another program, or one without versions, fails the
  build. So does one that cannot be read, once `released` in `config.toml`
  is `true`.
- **The guide to installing** is `templates/partials/install.html`. The page
  picks the reader's system from what the browser says of itself, in
  `static/js/first.js`, and sends that nowhere; without scripts the guide
  shows everything. Before the first release it lists every way to install.
  From then on it lists those that the notice has files for, and Homebrew
  where `homebrew` in `config.toml` is `true`. Downloads come from the notice,
  and must be files of the releases of Huntu's repository. The commands are
  those of `packages.veiledproject.org`.

The page keeps these rules:

- **It loads nothing from another host**, fonts included, so that no
  third party learns who reads it. The page's Content-Security-Policy
  makes the browser refuse such a load, and the checks look for one.
- **It works without JavaScript.** It then shows Huntu turned on.
- **It respects reduced motion.**
- **It never shows the reader's own address or place.** The addresses and
  names on it are examples.

## Building and checking

You need Zola, at the release that
[`.github/zola/Dockerfile`](.github/zola/Dockerfile) names, and Python 3.9 or
later. The build reads the release notice, so it needs the
network. Until `released` is `true` it works without, and shows "Unreleased".

```sh
zola build
python3 checks/pages/files.py
```

`files.py` reads the built site in `public/`. It fails on broken HTML, a link or
file that leads nowhere, a page without a language, a title or a description, a
template value left unfilled, a page without a strict Content-Security-Policy,
and anything that would be loaded from another host.

To build with the image that the published site uses:

```sh
docker build --tag zola .github/zola
docker run --rm --user "$(id -u):$(id -g)" --volume "$PWD:/site" --workdir /site zola build
```

To look at the page while you change it, run this, open
`http://127.0.0.1:1111/`, and stop it with Ctrl+C. Add `?on` to open it with Huntu on.

```sh
zola serve --interface 127.0.0.1
```

To try the built site in a browser, with Node.js 22 or later and Chrome or
Chromium:

```sh
node checks/pages/browser.mjs --shots shots public
```

At several sizes it looks for errors, requests to other hosts, parts wider than
the screen and anything that moves while the page loads. It also tries the page
without scripts, with reduced motion, in forced colours and by keyboard, and
measures contrast. It leaves pictures in `shots/`. `--firefox` adds Firefox and,
on a Mac with Xcode's command line tools, `--webkit` adds Safari's engine.

To see what a change does to the pictures, take them before the change:

```sh
node checks/pages/browser.mjs --shots shots/before public
```

Then make the change, build again, and compare:

```sh
node checks/pages/browser.mjs --shots shots/after --against shots/before public
```

To check the Markdown files, and that the Zola image and the workflow's actions
are pinned:

```sh
python3 checks/source/documents.py
python3 checks/source/pinned.py
```

[CONTRIBUTING.md](CONTRIBUTING.md) says which of these to run after a change.

## Publishing

`.github/workflows/pages.yml` builds the page with the pinned Zola, runs the
checks and deploys `public/` to GitHub Pages. It runs on every push to `main`,
every day and on demand.

The last job compares the published site with the build that it uploaded, and
tries its certificate, redirects and 404, with `checks/pages/live.py`. GitHub Pages
may serve the old files for some minutes, so the job tries for up to ten.

GitHub turns off scheduled workflows in a repository with no activity for 60
days. Run the workflow by hand to turn the daily build back on.

To set up the address in a new repository:

1. In the repository's Pages settings, choose GitHub Actions as the source.
2. Verify the domain for the GitHub organization. Point it at GitHub Pages as
   GitHub's documentation sets out, with `www` as a `CNAME` to
   `veiledproject.github.io`.
3. Set the custom domain in the Pages settings only once `www` resolves: the
   certificate covers the names that resolve to GitHub when the domain is set.
   Turn on HTTPS once GitHub has issued the certificate.
4. Set `published` in `config.toml` to `true` once search engines may list
   the page.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Issues and pull requests here are open to
collaborators only.

## Trademarks

The MIT licence covers this site's code, text and images, not the names
and marks it shows. Tor is a trademark of The Tor Project; all rights
reserved. Huntu and this site are not endorsed or sponsored by, or
affiliated with, the [Tor Project](https://www.torproject.org). Mac, macOS,
Windows and Linux are trademarks of their owners.

## Licence

MIT: see [LICENSE-MIT](LICENSE-MIT). The fonts are under the SIL Open
Font License, in `static/fonts/`.

Maintainers: see [MAINTAINERS.md](MAINTAINERS.md).

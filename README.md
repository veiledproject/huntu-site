# Huntu's website

The website of Huntu, a VPN that makes a computer's connections
anonymous. It is one page, built with [Zola](https://www.getzola.org/).

| Path | What it is |
|------|------------|
| `config.toml` | Zola's settings: the site's address, whether search engines may list it, where the newest release is announced, the address of Huntu's repository and whether it is public, and whether Homebrew has Huntu. |
| `templates/index.html` | The page. |
| `templates/partials/` | Parts of the page: the wordmark, the rune word, the state of the release, the guide to installing, and the policy that keeps the browser from loading anything from another host. |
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
| `checks/pages/files.py` | Reads the files of the built site: links, structure, metadata, the policy, and nothing loaded from another host. |
| `checks/pages/browser.mjs` | Tries the built site in Chrome, with `chrome.mjs` beside it, in Safari's engine, with `webkit.swift`, and in Firefox. |
| `checks/pages/rules.json` | What `files.py` and `browser.mjs` need to know of this site. |
| `checks/pages/live.py` | Compares the published site with the build, and tries its certificate, redirects and 404. |
| `checks/source/documents.py` | Checks the Markdown files: links, headings and code blocks. |
| `checks/source/pinned.py` | Checks that the Zola image and the workflow's actions are pinned. |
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
  those of [packages.veiledproject.org](https://packages.veiledproject.org).

The page keeps these rules:

- **It loads nothing from another host**, fonts included, so that no
  third party learns who reads it. The page's Content-Security-Policy
  makes the browser refuse such a load, and the checks look for one.
- **It works without JavaScript.** It then shows Huntu turned on.
- **It respects reduced motion.**
- **It never shows the reader's own address or place.** The addresses and
  names on it are examples.

## Building and checking

You need Zola, at the release named in
[`.github/zola/Dockerfile`](.github/zola/Dockerfile), and Python 3.9 or
later. The build reads the release notice, so it needs the network; until
`released` is `true`, it works without and shows "Unreleased".

    zola build
    python3 checks/pages/files.py

The release is named in one place, that Dockerfile. To build with
exactly the image the published site uses:

    docker build --tag zola .github/zola
    docker run --rm --user "$(id -u):$(id -g)" --volume "$PWD:/site" --workdir /site zola build

`files.py` reads `public/` only. It fails on an element left open, an id
used twice, a link or a loaded file that does not exist, a page without a
language, a title or a description, a template value left unfilled, a page
without a strict Content-Security-Policy, and anything that would be loaded
from another host.

After a change to how a page looks or behaves, try it in a browser too:

    node checks/pages/browser.mjs --shots shots public

It needs Node.js 22 or later and Chrome or Chromium. At several sizes it
looks for errors, requests to other hosts, parts wider than the screen and
anything that moves while the page loads. It also tries the page without
scripts, with reduced motion, in forced colours and by keyboard, and measures
contrast. Look at the pictures it leaves in `shots/`. `--firefox` tries
Firefox as well and, on a Mac with Xcode's command line tools, `--webkit`
tries Safari's engine. To see what a change does to the pictures, keep those
of the build before it, and compare:

    node checks/pages/browser.mjs --shots shots/before public
    node checks/pages/browser.mjs --shots shots/after --against shots/before public

After a change to a Markdown file, the Zola image or the workflow:

    python3 checks/source/documents.py
    python3 checks/source/pinned.py

To look at the page while you change it:

    zola serve --interface 127.0.0.1

and open `http://127.0.0.1:1111/`. Add `?on` to open it with Huntu on. Stop
it with Ctrl+C when you are done.

## Publishing

`.github/workflows/pages.yml` builds the site with a pinned Zola release,
runs the checks, and deploys `public/` to GitHub Pages from Actions. It
rebuilds on every push to `main`, every day, and on demand, so that Huntu's
release workflow can start it once the notice of a release is served.
GitHub turns off scheduled workflows in a repository with no activity for 60
days; run the workflow by hand to turn the daily rebuild back on.

Once the site is deployed, the last job of the workflow compares it with the
build that it uploaded, by `checks/pages/live.py`. The host may serve the old
files for some minutes, so the job tries for up to ten.

To serve it at the address that `config.toml` names:

1. In the repository's Pages settings, choose GitHub Actions as the source.
2. Verify the domain for the GitHub organization, and point it at GitHub
   Pages as GitHub's documentation sets out, with `www` as a `CNAME` to
   `veiledproject.github.io`.
3. Set the custom domain in the Pages settings only once `www` resolves:
   the certificate covers the names that resolve to GitHub when the domain
   is set. Turn on HTTPS once GitHub has issued the certificate.
4. Set `published` in `config.toml` to `true` once search engines may list
   the page.

## Trademarks

The MIT licence covers this site's code, text and images, not the names
and marks it shows. Tor is a trademark of The Tor Project; all rights
reserved. Huntu and this site are not endorsed or sponsored by, or
affiliated with, the [Tor Project](https://www.torproject.org). Mac, macOS,
Windows and Linux are trademarks of their owners.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Licence

MIT: see [LICENSE-MIT](LICENSE-MIT). The fonts are under the SIL Open
Font License, in `static/fonts/`.

Maintainers: see [MAINTAINERS.md](MAINTAINERS.md).

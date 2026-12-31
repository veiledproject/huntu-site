# Contributing

Issues and pull requests in this repository are open to its
collaborators only. A change is welcome when it keeps
the rules in [README.md](README.md): nothing loaded from another host, a
page that works without JavaScript and with reduced motion, and claims
that are true. The site is built with Zola, at the release named
in [`.github/zola/Dockerfile`](.github/zola/Dockerfile).

The Veiled Project's
[code of conduct](https://github.com/veiledproject/.github/blob/main/CODE_OF_CONDUCT.md)
applies here.

## Making a change

1. Make the change. The table in [README.md](README.md) says which file holds
   what.
2. Run `zola serve --interface 127.0.0.1` and look at the page in a wide
   and a narrow window, with the switch off and on, with your system set
   to reduce motion, and with JavaScript off. Work the switch with the
   keyboard too. After a change to a scene, look at it in Safari and
   Firefox as well.
3. Agree on a change to how a scene looks with the maintainer first. The
   pictures and films of the scenes have to be rendered again to match, and
   nothing in this repository does that.
4. Say only what Huntu's README says, and keep the limits it names.
   Huntu makes connections anonymous, not a person: a site still knows who
   signs in to it. Say "your browser, mail and apps", never "every app",
   since calls that go straight from one person to the other don't work
   through Tor, and many games don't either.
5. Run the checks that the next section names.

Never write a version into the page: the build reads it from Huntu's
release notice.

## What to run

[README.md](README.md#building-and-checking) gives the commands. All that you run
must report no problems.

| After a change to | Run | Takes |
|-------------------|-----|-------|
| Text | `zola build`, `files.py` | Some seconds |
| How a page looks or behaves | Those for text, then `browser.mjs`, and look at the pictures | About two minutes |
| A Markdown file, the Zola image or the workflow | `documents.py`, `pinned.py` | A second |

The checks find every page by themselves, so a new page needs no test of its own.
If a page has a good reason to differ from what they ask, give it an entry with
that reason in `checks/pages/rules.json`.

If the page and Huntu disagree, find out which is wrong. The page describes what
Huntu does, and never promises more. A fault in Huntu is fixed there.

## Review

No check runs on a pull request, only once it is merged, so say in it what you
ran and what you looked at. It needs one approval, with every thread resolved,
and is merged by squash or rebase.

A contribution is taken under the licence of this repository, the
[MIT licence](LICENSE-MIT).

## Commit messages

Begin the first line with the area the change touches, then say what the
change does, in the imperative and lowercase, with no full stop and
within about 72 characters: `scenes: slow the ravens`. A change to the
whole site names no area. After a blank line, explain why, where the first
line does not say it. A pull request's title takes the same form, since a
squash merge makes it the commit's first line.

| Area | What it covers |
|------|----------------|
| `page` | The markup and text in `templates/` and `content/_index.md`, `config.toml`, `static/js/page.js` and `static/js/first.js`. |
| `style` | `static/css/` and `static/fonts/`. |
| `scenes` | `static/js/scenes.js`, `static/js/raven.js`, `static/img/` and `static/film/`. |
| `icons` | The icons, the web manifest and the social preview. |
| `checks` | `checks/`. |
| `ci` | The workflow in `.github/workflows/`. |
| `deps` | The pinned actions and the Zola image; Dependabot uses this area. |
| `docs` | README.md, CONTRIBUTING.md and MAINTAINERS.md. |

## Writing

Write plain, direct English for someone who has never heard of Tor. Claim
nothing Huntu does not do. Avoid marketing words such as "powerful",
"seamless" or "robust", and exclamation marks.

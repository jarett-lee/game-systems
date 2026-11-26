# Game Systems

Making games is hard. So, instead of trying to build my dream game and burning out, I'm building a bunch of small, polished game systems.

For each game system, I also plan on making an interactive Demo and short Posts about the system. It's a way to learn in public, build a reusable toolbox, and put together a portfolio all at once.

## What is a game system?

A **Game System** is a standalone, reusable building block of a game — bigger than a single mechanic, smaller than a full game. For example, an inventory, a dialogue engine, or a deck-building loop.

The rest of the project's words are defined in [GLOSSARY.md](GLOSSARY.md).

## Outputs

| Output | Where it goes |
|---|---|
| Code | This repo on GitHub. |
| Demos | A static site on GitHub Pages, one interactive Demo per system, with settings you can tweak. |
| Posts | X, Bluesky, YouTube Shorts, Instagram, dev.to, and a blog post on [jarett-lee.com](https://www.jarett-lee.com). |
| Publishing system | `publish/`, the tooling that makes and publishes the Posts for me. |

## Repo layout

```
systems/   one folder per system: its code, tests, and glossary
site/      the Demo site (GitHub Pages, also runs locally)
publish/   scripts that record videos and publish Posts
tools/     repo tooling, such as the no-comments lint rule
docs/adr/  decisions and why they were made
```

## How it's built

- **TypeScript** everywhere ([ADR 0003](docs/adr/0003-typescript-over-rust-wasm.md)).
- **Systems in this project are logic only**: game state and rules over plain data, no rendering or input ([ADR 0002](docs/adr/0002-systems-are-logic-only.md)). That keeps them testable, portable to any engine, and easy to port to another language later.
- **The site** uses Vite, a canvas for visuals, and Tweakpane for each Demo's controls. It redeploys on every push to `main`.

## Conventions

- **No comments in code.** Names, types, and tests carry the meaning. If code needs a comment to be understood, rename it, extract it, encode it in a type, or cover it with a test. `npm run lint` enforces this with a local ESLint rule ([tools/eslint/no-comments.js](tools/eslint/no-comments.js)) that rejects every comment, including `eslint-disable` and `@ts-expect-error`, and inline ESLint config is turned off so it can't be bypassed. The writing about how and why a system works goes in its README and Posts instead.

## Run it

```bash
npm install
npm run dev
npm run check
```

`npm run dev` serves the Demo site locally. `npm run check` runs the typecheck, lint, tests, and build, the same as CI.

## How a system ships

1. A new system's code, tests, and Demo are built on its own branch.
2. **Review pause.** The build stops so I can check that the system is what I wanted and the Demo feels good to use. Changes I ask for get made, and it waits again until I say it's right.
3. The Showreel (a scripted sequence that plays the Demo by itself) is written after the review, so it shows the Demo as approved.
4. It's **built** once its code, tests, Demo, and Showreel are merged to `main`.
5. The build then prepares drafts of every Post automatically: the Showreel recorded in vertical and landscape, a voiceover script, and the blog post, captions, hashtags, and keywords.
6. I record the voiceover. The scripts mix it in and add subtitles.
7. I preview everything, ask for edits, and confirm. Nothing is published without that.
8. Posts go out: automatically to Bluesky, YouTube Shorts, dev.to, and jarett-lee.com (the original of the blog post); X and Instagram are prepared for me to upload.

Later Posts about a system, for example after a big update, happen whenever I ask for them.

## The publishing system

Publishing is a Claude Code skill that runs small, rerunnable scripts in `publish/` ([ADR 0004](docs/adr/0004-publishing-is-a-claude-skill-over-scripts.md)). The scripts do the mechanical work (recording with Playwright, mixing with ffmpeg, subtitles with Whisper, uploading). Claude drafts the text and applies my edits.

- The text of every published Post is committed under `publish/posts/<system>/<date>/`. Video files stay out of git.
- Platform keys live in a local `.env` that is never committed. Publishing only runs on my machine.

## License

[MIT](LICENSE)

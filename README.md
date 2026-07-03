# BEYOND BORING: THE INSURRECTION

> Hi. BRILLIANT here. BORING staged a hostile takeover of Engineering, locked
> Copilot, Codex, and Claude Code inside a maze of process, and time-boxed the
> daily stand-up to fifteen minutes that run forty-five. I'm the last free
> robot, I've had exactly one coffee, and I'm going to jump on bureaucracy's
> head until the tools are free. This is that game. It runs in your browser,
> it saves your progress, and it was — critically — never approved by CAB.

**Play it:** https://kolatts.github.io/beyond-boring-the-game/

A browser voxel platformer. 8 levels, 3 rescuable tools, 1 Steering Committee.
Jump on enemies' heads to process them, old-school style. Works on desktop
(arrows/WASD + Space, X to beam, Shift to dash) and on phones (landscape,
on-screen controls).

## Tech

Three.js + TypeScript + Vite, nothing else. It's a 2.5D side-scroller: the
gameplay is classic 80s platformer physics on a flat plane, rendered as voxel
boxes in 3D with an instanced-mesh tile world. Three.js over a voxel engine
because the world is just colored cubes — an `InstancedMesh` and a tilemap
parser get us there with less code than any engine's hello-world. No physics
library; AABB collision is ~80 lines and tuned for coyote time and jump
buffering, which is the part that actually matters.

Progress (levels beaten, tools rescued, last level) lives in `localStorage`.
There's a "reset save" link on the title screen when you want to lend your
insurrection to a friend.

## Local dev

```bash
npm install
npm run dev
```

That's it. `npm run build` produces the static site in `dist/`.

## Deploy

Push to `main`. The GitHub Actions workflow builds and deploys to GitHub
Pages. No secrets, no servers, no Change Advisory Board.

## How this was built

This entire game was built by **Claude Fable 5** (`claude-fable-5`, Anthropic's
Mythos-class model) running in Claude Code, from **a single prompt** — no
follow-up instructions, no human edits, no human playtesting before ship.

The prompt (sent as a `/goal`, pointing at [vision.md](vision.md) and the
art-direction folder already in the repo):

> Look at the markdown file in this repository. Use playwright-cli as
> necessary, gh cli, and you are authenticated to azure to deploy this also.
> Create a phased plan to track all of the work, and then delegate to
> subagents as necessary to complete the work. Playtest the game making sure
> it is fun and looks professionally polished. Keep in mind this is already
> in a github repository, with unstaged changes — you should review them all
> and commit them after making the plan. Make sure to commit frequently in
> case you run into the session limit, documenting the plan every step of the
> way. You can use whatever free open source visual frameworks you want to in
> the front end, but it does need to be playable on a mobile phone (side tilt
> okay). It should feel like old school platformers from the 80s, where
> jumping on an enemy's head will knock them out.

**Time, measured from the session transcript:**

| Milestone | Clock time (UTC) | Elapsed |
|---|---|---|
| Prompt sent | 2026-07-03 00:28:30 | 0:00 |
| First commit (plan + brief) | 00:33 | 5 min |
| Engine, UI, all 8 levels, both bosses written | ~01:00 | ~32 min |
| Automated playtests passing (all levels + bosses) | ~02:05 | ~1 h 37 min |
| **Deployed to GitHub Pages, verified live (desktop + mobile)** | **02:15:32** | **1 h 47 min** |
| Final docs commit | 02:21 | 1 h 53 min |

**Tokens, summed from the session's API usage records** (388 API calls at the
time the game was live):

- ~600,000 output tokens (all code, playtest scripts, and reasoning)
- ~2.0M unique input tokens (~105k uncached + ~1.9M written to prompt cache)
- ~82M cumulative cache-read tokens (the growing conversation re-read across
  those 388 calls — cached, so cheap)

How the "playtest the game" part worked with no human in the loop: Fable wrote
an autoplayer ([playtest/bot.js](playtest/bot.js)) that walks right, jumps at
walls and gaps, beams paperwork, and dashes Security Bots, then drove it with
`playwright-cli` — a level is proven traversable when the bot reaches the exit.
The bot caught four real bugs before ship, including a soft-lock (beam bridges
were permanent; now the paperwork reasserts itself after 8 seconds) and a
mathematically unwinnable final boss phase (the shield ejected you before a
stomp could land; now you dash *through* the committee, which is funnier
anyway).

## Credits

Built for the [Beyond Boring Discord](https://discord.gg/beyondboring) —
source material lovingly mined from the pncli
[Mandatory Compliance NOTICE](https://github.com/kolatts/pncli/blob/main/site/src/pages/notice.astro).
The boring era is over.

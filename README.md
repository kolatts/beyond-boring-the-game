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

## Credits

Built for the [Beyond Boring Discord](https://discord.gg/beyondboring) —
source material lovingly mined from the pncli
[Mandatory Compliance NOTICE](https://github.com/kolatts/pncli/blob/main/site/src/pages/notice.astro).
The boring era is over.

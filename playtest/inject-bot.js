// playwright-cli run-code --filename=playtest/inject-bot.js
// Installs window.autoPlay(levelId) — a naive player: walks right, jumps at
// walls/gaps, double-jumps at apex, beams paperwork, dashes security bots.
// Completing a level proves it is traversable start→exit.

async (page) => {
  await page.evaluate(() => {
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const key = (code, type) => window.dispatchEvent(new KeyboardEvent(type, { code }));
    const tap = async (code, ms = 60) => { key(code, 'keydown'); await sleep(ms); key(code, 'keyup'); };

    window.autoPlay = async function autoPlay(levelId, maxSec = 110) {
      const bb = window.__bbti;
      bb.start(levelId);
      await sleep(500);
      const s = bb.session();
      const p = s.player;
      const w = s.world;
      const events = [];
      let maxX = 0, stuckTicks = 0, jumping = 0;

      key('ArrowRight', 'keydown');
      const t0 = performance.now();
      try {
        while (performance.now() - t0 < maxSec * 1000) {
          await sleep(80);
          const snap = s.snapshot();
          if (snap.completing) {
            return { ok: true, secs: +((performance.now() - t0) / 1000).toFixed(1), hp: snap.hp, events };
          }
          const has = (t) => snap.abilities.includes(t);

          // beam paperwork ahead at torso height (tile code 4 = Paperwork)
          if (has('codex')) {
            for (let i = 1; i <= 7; i++) {
              const t = w.tileAt(p.x + i, p.y + 0.7);
              if (t === 4) { await tap('KeyX'); events.push(`beam@${p.x | 0}`); break; }
              if (t === 1 || t === 5) break;
            }
          }
          // dash at security bots ahead
          if (has('claude')) {
            const bot = s.enemies.find((e) => e.constructor.name === 'SecurityBot' && e.alive && e.x > p.x && e.x - p.x < 3);
            if (bot) { await tap('ShiftLeft'); events.push(`dash@${p.x | 0}`); }
          }

          // gap ahead → proactive jump; wall ahead (stuck) → jump
          const gapAhead = p.grounded &&
            !w.isSolid(w.tileAt(p.x + 1.1, p.y - 0.6)) &&
            !w.isSolid(w.tileAt(p.x + 1.6, p.y - 0.6)) &&
            w.tileAt(p.x + 1.1, p.y - 0.6) !== 2;
          if (p.x <= maxX + 0.04) stuckTicks++; else { stuckTicks = 0; maxX = p.x; }

          if ((gapAhead || stuckTicks > 3) && p.grounded && jumping <= 0) {
            jumping = 8;
            key('Space', 'keydown');
            (async () => {
              await sleep(300);
              key('Space', 'keyup');
              if (has('copilot')) { await sleep(60); await tap('Space', 250); } // double jump at apex
            })();
            events.push(`jump@${p.x | 0}${gapAhead ? 'gap' : 'wall'}`);
            if (stuckTicks > 3) stuckTicks = 0;
          }
          jumping--;
        }
        const fin = s.snapshot();
        return { ok: false, x: +fin.x.toFixed(1), y: +fin.y.toFixed(1), hp: fin.hp, events: events.slice(-14) };
      } finally {
        key('ArrowRight', 'keyup');
      }
    };

    window.__botRun = (levelId) => {
      window.__botDone = null;
      window.autoPlay(levelId).then((r) => (window.__botDone = r), (e) => (window.__botDone = { ok: false, error: String(e) }));
      return 'started ' + levelId;
    };
  });
  return 'bot installed';
}

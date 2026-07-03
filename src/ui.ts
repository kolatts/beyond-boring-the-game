// DOM UI: screens, HUD, captions, toasts, level grid. No framework — the
// whole interface is a compliance memo that learned to move.

import { LEVELS, type LevelDef } from './game/levels';
import { MAX_HP, TOOL_NAMES, type ToolId } from './game/const';
import type { SaveData } from './save';

const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

export class UI {
  private captionTimer = 0;
  private toastTimer = 0;

  showScreen(name: 'title' | 'select' | 'pause' | 'win' | 'interstitial' | 'none'): void {
    for (const s of ['title', 'select', 'pause', 'win', 'interstitial']) {
      $(`screen-${s}`).classList.toggle('hidden', s !== name);
    }
  }

  setHudVisible(v: boolean): void {
    $('hud').classList.toggle('hidden', !v);
  }

  setTouchVisible(v: boolean): void {
    $('touch').classList.toggle('hidden', !v);
  }

  updateTitleButtons(hasSave: boolean): void {
    $('btn-continue').classList.toggle('hidden', !hasSave);
    $('btn-start').textContent = hasSave ? 'NEW GAME' : 'START INSURRECTION';
  }

  setIntegrity(hp: number, max = MAX_HP): void {
    const holder = $('integrity-pips');
    if (holder.children.length !== max) {
      holder.innerHTML = '';
      for (let i = 0; i < max; i++) {
        const pip = document.createElement('div');
        pip.className = 'pip';
        holder.appendChild(pip);
      }
    }
    Array.from(holder.children).forEach((el, i) => {
      const was = !el.classList.contains('empty');
      const is = i < hp;
      el.classList.toggle('empty', !is);
      if (was && !is) {
        el.classList.remove('hurt');
        void (el as HTMLElement).offsetWidth; // restart animation
        el.classList.add('hurt');
      }
    });
  }

  setTools(tools: Set<ToolId>): void {
    const holder = $('tool-badges');
    holder.innerHTML = '';
    (['copilot', 'codex', 'claude'] as ToolId[]).forEach((t) => {
      const b = document.createElement('span');
      b.className = 'tool-badge' + (tools.has(t) ? ' owned' : '');
      b.textContent = tools.has(t) ? TOOL_NAMES[t] : '?????';
      holder.appendChild(b);
    });
    // reveal ability buttons on touch
    $('t-beam').classList.toggle('locked', !tools.has('codex'));
    $('t-dash').classList.toggle('locked', !tools.has('claude'));
  }

  setLevelName(def: LevelDef): void {
    $('hud-level-name').textContent = `${def.num}/${LEVELS.length} · ${def.name.toUpperCase()}`;
  }

  caption(speaker: string, text: string, boring = false): void {
    const c = $('caption');
    c.innerHTML = `<span class="speaker">${speaker}:</span> ${escapeHtml(text)}`;
    c.classList.toggle('boring-speaks', boring);
    c.classList.remove('hidden');
    window.clearTimeout(this.captionTimer);
    const dur = Math.max(2600, Math.min(7000, text.length * 55));
    this.captionTimer = window.setTimeout(() => c.classList.add('hidden'), dur);
  }

  toast(msg: string): void {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => t.classList.add('hidden'), 2200);
  }

  hideTransients(): void {
    $('caption').classList.add('hidden');
    $('toast').classList.add('hidden');
  }

  /** Interstitial memo before a level. Calls `go` when the player clocks in. */
  interstitial(def: LevelDef, go: () => void): void {
    $('inter-tag').textContent = def.clause;
    $('inter-title').textContent = `${def.num}. ${def.name}`;
    $('inter-text').textContent = def.memo;
    this.showScreen('interstitial');
    const btn = $('btn-inter-go');
    const fresh = btn.cloneNode(true) as HTMLElement; // drop old listeners
    btn.replaceWith(fresh);
    fresh.addEventListener('click', go, { once: true });
  }

  buildLevelGrid(save: SaveData, onPick: (def: LevelDef) => void): void {
    const grid = $('level-grid');
    grid.innerHTML = '';
    LEVELS.forEach((def, i) => {
      const unlocked = i === 0 || save.completed.includes(LEVELS[i - 1].id);
      const done = save.completed.includes(def.id);
      const card = document.createElement('button');
      card.className = 'level-card' + (unlocked ? '' : ' locked') + (done ? ' done' : '');
      card.innerHTML = `
        <span class="level-num">LEVEL ${String(def.num).padStart(2, '0')}</span>
        <span class="level-title">${escapeHtml(def.name)}</span>
        ${def.tool ? `<span class="level-badge">⚿ ${TOOL_NAMES[def.tool]} HELD HERE</span>` : ''}
        ${def.boss ? `<span class="level-badge">☠ BOSS</span>` : ''}
        ${done ? '<span class="level-check">✓</span>' : ''}
      `;
      if (unlocked) card.addEventListener('click', () => onPick(def));
      grid.appendChild(card);
    });
  }

  showCredits(): void {
    $('credits').innerHTML = [
      '<span class="credit-orange">COPILOT</span> — free. Autocompleting sunsets.',
      '<span class="credit-orange">CODEX</span> — free. Refactoring the org chart.',
      '<span class="credit-orange">CLAUDE CODE</span> — free. Already shipped four things.',
      '',
      'BORING has been reassigned to a working group',
      'to define the charter of a future working group.',
      '',
      'The stand-up is over. Everyone just… works now.',
      '',
      '<span class="credit-orange">Made for the Beyond Boring Discord.</span>',
      'CAB was not consulted.',
    ].join('<br/>');
    this.showScreen('win');
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

import * as THREE from 'three';
import './style.css';
import { GameSession } from './game/game';
import { LEVELS, levelById, type LevelDef } from './game/levels';
import type { ToolId } from './game/const';
import { UI } from './ui';
import { initInput, getInput, consumeInput, isTouchDevice } from './input';
import { loadSave, writeSave, resetSave, hasSave, type SaveData } from './save';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const ui = new UI();
initInput();

type State = 'title' | 'select' | 'playing' | 'paused' | 'interstitial' | 'win';
let state: State = 'title';
let session: GameSession | null = null;
let save: SaveData = loadSave();

function $(id: string): HTMLElement { return document.getElementById(id)!; }

// ── State transitions ────────────────────────────────────────────────

function toTitle(): void {
  endSession();
  state = 'title';
  ui.showScreen('title');
  ui.setHudVisible(false);
  ui.setTouchVisible(false);
  ui.hideTransients();
  ui.updateTitleButtons(hasSave());
}

function toSelect(): void {
  endSession();
  state = 'select';
  save = loadSave();
  ui.buildLevelGrid(save, (def) => toInterstitial(def));
  ui.showScreen('select');
  ui.setHudVisible(false);
  ui.setTouchVisible(false);
  ui.hideTransients();
}

function toInterstitial(def: LevelDef): void {
  endSession();
  state = 'interstitial';
  ui.interstitial(def, () => startLevel(def));
}

function startLevel(def: LevelDef): void {
  endSession();
  state = 'playing';
  save = loadSave();
  save.lastLevel = def.id;
  writeSave(save);

  const abilities = new Set<ToolId>(save.tools);
  session = new GameSession(def, abilities, {
    setIntegrity: (hp, max) => ui.setIntegrity(hp, max),
    setTools: (tools) => ui.setTools(tools),
    toast: (m) => ui.toast(m),
    caption: (s, t, b) => ui.caption(s, t, b),
    onToolRescued: (tool) => {
      if (!save.tools.includes(tool)) {
        save.tools.push(tool);
        writeSave(save);
      }
    },
    onComplete: () => {
      if (!save.completed.includes(def.id)) save.completed.push(def.id);
      writeSave(save);
      const next = LEVELS[LEVELS.findIndex((l) => l.id === def.id) + 1];
      if (next) {
        toInterstitial(next);
      } else {
        endSession();
        state = 'win';
        ui.setHudVisible(false);
        ui.setTouchVisible(false);
        ui.hideTransients();
        ui.showCredits();
      }
    },
  });
  session.resize(window.innerWidth, window.innerHeight);
  ui.setLevelName(def);
  ui.showScreen('none');
  ui.setHudVisible(true);
  ui.setTouchVisible(isTouchDevice());
}

function endSession(): void {
  session?.dispose();
  session = null;
}

function togglePause(): void {
  if (state === 'playing') {
    state = 'paused';
    ui.showScreen('pause');
  } else if (state === 'paused') {
    state = 'playing';
    ui.showScreen('none');
  }
}

// ── Menu wiring ──────────────────────────────────────────────────────

$('btn-start').addEventListener('click', () => {
  resetSave();
  save = loadSave();
  toInterstitial(LEVELS[0]);
});
$('btn-continue').addEventListener('click', () => {
  save = loadSave();
  const target = (save.lastLevel && levelById(save.lastLevel)) ||
    LEVELS.find((l) => !save.completed.includes(l.id)) || LEVELS[0];
  toInterstitial(target);
});
$('btn-select').addEventListener('click', toSelect);
$('btn-select-back').addEventListener('click', toTitle);
$('btn-reset-save').addEventListener('click', () => {
  if (confirm('Reset all progress? This cannot be undone. (Unlike most decisions here, this one is instant.)')) {
    resetSave();
    save = loadSave();
    ui.updateTitleButtons(false);
  }
});
$('btn-pause').addEventListener('click', togglePause);
$('btn-resume').addEventListener('click', togglePause);
$('btn-restart').addEventListener('click', () => {
  const id = save.lastLevel;
  const def = (id && levelById(id)) || LEVELS[0];
  startLevel(def);
});
$('btn-quit').addEventListener('click', toSelect);
$('btn-win-back').addEventListener('click', toTitle);

// ── Rotate hint (portrait phones) ────────────────────────────────────

function checkOrientation(): void {
  const portrait = window.innerHeight > window.innerWidth * 1.2 && isTouchDevice();
  $('rotate-hint').classList.toggle('hidden', !portrait);
}

// ── Resize ───────────────────────────────────────────────────────────

function onResize(): void {
  renderer.setSize(window.innerWidth, window.innerHeight);
  session?.resize(window.innerWidth, window.innerHeight);
  checkOrientation();
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', onResize);
onResize();

// ── Main loop ────────────────────────────────────────────────────────

// ── Dev/playtest hooks ───────────────────────────────────────────────
// ?level=vault&tools=copilot,codex jumps straight into a level.
// window.__bbti exposes read/drive access for automated playtesting.

const qs = new URLSearchParams(location.search);
const qsLevel = qs.get('level');
if (qsLevel && levelById(qsLevel)) {
  const tools = (qs.get('tools')?.split(',').filter(Boolean) ?? []) as ToolId[];
  save = loadSave();
  save.tools = [...new Set([...save.tools, ...tools])];
  writeSave(save);
}

declare global {
  interface Window {
    __bbti?: {
      state: () => string;
      session: () => GameSession | null;
      start: (id: string) => void;
    };
  }
}
window.__bbti = {
  state: () => state,
  session: () => session,
  start: (id: string) => {
    const def = levelById(id);
    if (def) startLevel(def);
  },
};

let last = performance.now();
function frame(now: number): void {
  requestAnimationFrame(frame);
  const dt = Math.min((now - last) / 1000, 1 / 20);
  last = now;

  const input = getInput();
  if (input.pausePressed && (state === 'playing' || state === 'paused')) togglePause();

  if (state === 'playing' && session) {
    session.update(dt, input);
    renderer.render(session.scene, session.camera);
  } else if (state === 'paused' && session) {
    renderer.render(session.scene, session.camera);
  }
  consumeInput();
}
requestAnimationFrame(frame);

if (qsLevel && levelById(qsLevel)) {
  startLevel(levelById(qsLevel)!);
} else {
  toTitle();
}

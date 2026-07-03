// Unified keyboard + touch input. Exposes abstract game actions.

export interface InputState {
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean; // edge-triggered, consumed each frame
  beamPressed: boolean;
  dashPressed: boolean;
  pausePressed: boolean;
}

const state: InputState = {
  left: false, right: false,
  jumpHeld: false, jumpPressed: false,
  beamPressed: false, dashPressed: false, pausePressed: false,
};

const keys = new Set<string>();

function keyToAction(code: string): keyof InputState | 'jump' | null {
  switch (code) {
    case 'ArrowLeft': case 'KeyA': return 'left';
    case 'ArrowRight': case 'KeyD': return 'right';
    case 'Space': case 'ArrowUp': case 'KeyW': return 'jump';
    case 'KeyX': case 'KeyK': return 'beamPressed';
    case 'ShiftLeft': case 'ShiftRight': case 'KeyL': case 'KeyC': return 'dashPressed';
    case 'Escape': case 'KeyP': return 'pausePressed';
    default: return null;
  }
}

export function initInput(): void {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const a = keyToAction(e.code);
    if (!a) return;
    e.preventDefault();
    keys.add(e.code);
    if (a === 'jump') { state.jumpHeld = true; state.jumpPressed = true; }
    else if (a === 'left') state.left = true;
    else if (a === 'right') state.right = true;
    else state[a] = true;
  });
  window.addEventListener('keyup', (e) => {
    const a = keyToAction(e.code);
    if (!a) return;
    keys.delete(e.code);
    if (a === 'jump') state.jumpHeld = false;
    else if (a === 'left') state.left = false;
    else if (a === 'right') state.right = false;
  });
  window.addEventListener('blur', () => {
    keys.clear();
    state.left = state.right = state.jumpHeld = false;
  });

  bindTouch();
}

function bindTouch(): void {
  const hold = (id: string, on: () => void, off: () => void) => {
    const el = document.getElementById(id);
    if (!el) return;
    const down = (e: Event) => { e.preventDefault(); el.classList.add('pressed'); on(); };
    const up = (e: Event) => { e.preventDefault(); el.classList.remove('pressed'); off(); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  };
  hold('t-left', () => (state.left = true), () => (state.left = false));
  hold('t-right', () => (state.right = true), () => (state.right = false));
  hold('t-jump',
    () => { state.jumpHeld = true; state.jumpPressed = true; },
    () => (state.jumpHeld = false));
  hold('t-beam', () => (state.beamPressed = true), () => {});
  hold('t-dash', () => (state.dashPressed = true), () => {});
}

export function getInput(): InputState {
  return state;
}

/** Clear edge-triggered flags. Call once per frame after reading. */
export function consumeInput(): void {
  state.jumpPressed = false;
  state.beamPressed = false;
  state.dashPressed = false;
  state.pausePressed = false;
}

export function isTouchDevice(): boolean {
  return window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
}

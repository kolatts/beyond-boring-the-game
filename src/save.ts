import type { ToolId } from './game/const';

const KEY = 'bbti-save-v1';

export interface SaveData {
  version: 1;
  completed: string[];
  tools: ToolId[];
  lastLevel: string | null;
}

const fresh = (): SaveData => ({ version: 1, completed: [], tools: [], lastLevel: null });

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const data = JSON.parse(raw) as SaveData;
    if (data.version !== 1 || !Array.isArray(data.completed)) return fresh();
    return data;
  } catch {
    return fresh();
  }
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Private browsing / quota — game still works, just won't persist.
  }
}

export function resetSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch { /* ignore */ }
}

export function hasSave(): boolean {
  const s = loadSave();
  return s.completed.length > 0 || s.tools.length > 0 || s.lastLevel !== null;
}

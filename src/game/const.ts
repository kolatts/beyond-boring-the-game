// Shared constants: palette, physics tuning, tile size.

export const TILE = 1;

// Physics (units/second; y-up)
export const GRAVITY = -34;
export const RUN_SPEED = 8.2;
export const RUN_ACCEL = 60;
export const AIR_ACCEL = 42;
export const FRICTION = 52;
export const JUMP_VEL = 14.8;   // jump height ≈ 3.2 tiles → single jump tops 3-tall walls, lands y4 platforms
export const DOUBLE_JUMP_VEL = 12; // +2.1 tiles → tops 5-tall walls, lands y6 platforms
export const STOMP_BOUNCE = 10.5;
export const STOMP_BOUNCE_HELD = 14.5;
export const COYOTE_TIME = 0.1;
export const JUMP_BUFFER = 0.12;
export const DASH_SPEED = 20;
export const DASH_TIME = 0.24;
export const DASH_COOLDOWN = 0.7;
export const MAX_FALL = -26;
export const HURT_ITIME = 1.1;
export const MAX_HP = 5;

// Palette (hex ints for three.js materials)
export const C = {
  ink: 0x22201d,
  paper: 0xf5efe0,
  paperDim: 0xd8d2c2,
  orange: 0xe87722,
  orangeBright: 0xff9a3c,
  officeWall: 0x8d897c,
  officeWallDark: 0x6e6a60,
  officeFloor: 0x9a9588,
  beige: 0xb9b1a0,
  grayDark: 0x55524a,
  screen: 0x161412,
  danger: 0xc0392b,
  fluor: 0xf4f7ec,
  paperwork: 0xcfc9b8,
  refactored: 0xe87722,
  liberated: 0xffb066,
} as const;

export const TOOL_NAMES: Record<ToolId, string> = {
  copilot: 'COPILOT',
  codex: 'CODEX',
  claude: 'CLAUDE CODE',
};

export const TOOL_ABILITY: Record<ToolId, string> = {
  copilot: 'AUTOCOMPLETE JUMP (double-jump)',
  codex: 'REFACTOR BEAM (turn paperwork into platforms)',
  claude: 'AGENTIC DASH (clear obstacles, pass Security Bots)',
};

export type ToolId = 'copilot' | 'codex' | 'claude';

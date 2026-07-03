// Level definitions. Maps are 12 rows tall (row 0 = top, y = 11 - rowIndex);
// ground is rows 10-11, entities stand on row 9 (y2).
//
// Movement vocabulary (see const.ts):
//   single jump → tops 3-tall walls, lands y3/y4 platforms
//   double jump (Copilot) → tops 5-tall walls, lands y5/y6 platforms
//   refactor beam (Codex) → collapses % structures into a bridge at beam height
//   agentic dash (Claude Code) → passes Security Bot fields, crosses wide gaps
//
// Legend:  # solid   = one-way desk   ^ shredder teeth   % paperwork (hurts; beamable)
//          S spawn   E exit   C checkpoint   T tool cage   + coffee (heal)
//          G golem   A architect   B security bot   W wraith   ! signage

import type { ToolId } from './const';

/** Column-precise row builder: r(width, [col, 'chars'], ...) */
function r(width: number, ...puts: [number, string][]): string {
  const arr: string[] = new Array(width).fill(' ');
  for (const [col, s] of puts) {
    for (let i = 0; i < s.length; i++) arr[col + i] = s[i];
  }
  return arr.join('');
}

/** Ground row: solid across `width` with pits cut out. */
function ground(width: number, ...pits: [number, number][]): string {
  const arr: string[] = new Array(width).fill('#');
  for (const [from, to] of pits) for (let x = from; x <= to; x++) arr[x] = ' ';
  return arr.join('');
}

const blank = (w: number) => r(w);

export interface LevelDef {
  id: string;
  num: number;
  name: string;
  clause: string;
  memo: string;
  quip: string;
  outro: string;
  rows: string[];
  signs: string[];
  tool?: ToolId;
  toolQuip?: string;
  boss?: 'cab' | 'steering';
  wallColor?: number;
  accentTiles?: number;
  fog?: { color: number; near: number; far: number };
}

// ── 1 · THE STAND-UP LOOP ────────────────────────────────────────────
const W1 = 100;
const L1: LevelDef = {
  id: 'standup',
  num: 1,
  name: 'The Stand-Up Loop',
  clause: 'NOTICE §1 — MANDATORY STAND-UP PARTICIPATION',
  memo: 'The daily stand-up is strictly time-boxed to fifteen (15) minutes.\nThe stand-up will run forty-five (45) minutes.\n\nBlockers may not be discussed. Schedule a separate meeting.',
  quip: 'Minute 44 of the 15-minute stand-up. I\'m leaving through the side door.',
  outro: '"Quick follow-up" declined. Forever.',
  signs: [
    'AGENDA: (1) what you did (2) what you will do (3) nothing else. MOVE with ◀ ▶ / A D.',
    'BLOCKERS? Schedule a separate meeting. Or JUMP (Space) over them.',
    'REMINDER: attendance is recorded. Jumping ON attendees processes them.',
    'SHREDDER MAINTENANCE: ongoing. Do not step in the shredder.',
    'SIDE DOOR → unauthorized. Perfect.',
  ],
  rows: [
    blank(W1),
    blank(W1),
    blank(W1),
    blank(W1),
    r(W1, [44, '+']),
    r(W1, [43, '===']),
    blank(W1),
    r(W1, [28, '+'], [62, '===']),
    r(W1, [27, '==='], [57, '===']),
    r(W1, [2, 'S'], [6, '!'], [15, '!'], [21, 'G'], [34, '!'], [40, 'C'], [47, 'G'], [52, '^^^'], [70, 'G'], [76, '!'], [90, '!'], [95, 'E']),
    ground(W1, [82, 84]),
    ground(W1, [82, 84]),
  ],
};

// ── 2 · JIRA TICKET TO REQUEST A JIRA TICKET ─────────────────────────
const W2 = 112;
const L2: LevelDef = {
  id: 'jira',
  num: 2,
  name: 'Jira Ticket to Request a Jira Ticket',
  clause: 'NOTICE §3 — JIRA TICKET REQUIREMENT',
  memo: 'Before running any command in a non-local environment, your team must\nfirst raise a Jira ticket requesting permission to raise a Jira ticket.\n\nApproval chain for --force: the CCO, the VP of Engineering,\ntwo (2) independent auditors, and your mother.',
  quip: 'The ticket to request a ticket got rejected for missing a ticket. Copilot\'s in here somewhere.',
  outro: 'Ticket closed as WON\'T FIX. The fix: leaving.',
  wallColor: 0x6d7178,
  accentTiles: 0x5b7a8c,
  tool: 'copilot',
  toolQuip: '"I\'ve been approved for eight months. Approved to do NOTHING." — AUTOCOMPLETE JUMP acquired! Press JUMP again in mid-air.',
  signs: [
    'PN-1024: Request permission to file PN-1025',
    'PN-1025: Request permission to request PN-1024. See PN-1024.',
    'STATUS: BLOCKED (blocked by: STATUS)',
    'Your --force flag requires your mother\'s written approval.',
    'This wall was approved. The way over it was not. (JUMP, then JUMP again.)',
  ],
  rows: [
    blank(W2),
    blank(W2),
    blank(W2),
    blank(W2),
    blank(W2),
    r(W2, [31, '+'], [94, '##']),
    r(W2, [94, '##']),
    r(W2, [18, '##'], [46, '##'], [50, '+'], [94, '##']),
    r(W2, [15, '=='], [18, '##'], [43, '=='], [46, '##'], [94, '##']),
    r(W2, [2, 'S'], [5, '!'], [12, 'G'], [18, '##'], [24, 'C'], [36, 'A'], [40, '!'], [46, '##'], [54, 'G'], [58, 'G'], [62, '!'], [66, 'C'], [78, 'A'], [84, '!'], [88, 'T'], [94, '##'], [98, '!'], [106, 'E']),
    ground(W2, [28, 29], [70, 72]),
    ground(W2, [28, 29], [70, 72]),
  ],
};

// ── 3 · THE PERMIT TIERS ─────────────────────────────────────────────
const W3 = 124;
const L3: LevelDef = {
  id: 'permits',
  num: 3,
  name: 'The Permit Tiers',
  clause: 'NOTICE §4 — CHANGE ADVISORY BOARD REVIEW',
  memo: 'All changes require a permit: STANDARD (10 business days),\nELEVATED (20), COMPLEX (30), or SIGNIFICANT (45).\n\nPermit tier is determined by a committee that meets quarterly\nto decide when to meet.',
  quip: 'Four permit tiers between me and the CAB. Autocomplete Jump, don\'t fail me now.',
  outro: 'All four permits acquired. None of them were checked.',
  wallColor: 0x7d7466,
  accentTiles: 0x8c6f4a,
  signs: [
    'TIER: STANDARD — allow 10 business days',
    'TIER: ELEVATED — allow 20 business days. The days are not consecutive.',
    'TIER: COMPLEX — allow 30 business days and a sacrifice',
    'TIER: SIGNIFICANT — allow 45 business days. Seasons will change.',
    'CAB CHAMBER AHEAD. Dress code: paperwork.',
  ],
  rows: [
    blank(W3),
    blank(W3),
    blank(W3),
    blank(W3),
    blank(W3),
    r(W3, [29, '##'], [44, '+'], [60, '##'], [91, '##']),
    r(W3, [29, '##'], [60, '##'], [91, '##']),
    r(W3, [25, '=='], [29, '##'], [44, '=='], [56, '=='], [60, '##'], [87, '=='], [91, '##'], [102, 'W']),
    r(W3, [29, '##'], [38, '=='], [60, '##'], [91, '##'], [108, 'W']),
    r(W3, [2, 'S'], [6, '!'], [12, 'G'], [24, 'C'], [29, '##'], [34, '!'], [42, '^^^^^'], [50, 'A'], [54, 'C'], [60, '##'], [65, '!'], [70, 'G'], [74, '^^^^'], [80, 'G'], [83, 'A'], [86, 'C'], [91, '##'], [96, '!'], [105, 'A'], [118, '!'], [121, 'E']),
    ground(W3, [18, 20], [112, 115]),
    ground(W3, [18, 20], [112, 115]),
  ],
};

// ── 4 · CHANGE ADVISORY BOARD (mini-boss) ────────────────────────────
const W4 = 50;
const L4: LevelDef = {
  id: 'cab',
  num: 4,
  name: 'The Change Advisory Board',
  clause: 'NOTICE §4 — CAB, CONVENED',
  memo: 'The Board will now vote on your change.\nThe Board consists of twelve members. None agree. All object.\n\nRemember: CAB does not approve software.\nCAB approves paperwork about software.\n\nOBJECTIVE: grab the STAMP, carry it to the glowing PODIUM. ×3.',
  quip: 'Twelve silhouettes, one vote each, zero agreement. I just need the paperwork to LOOK complete.',
  outro: 'Motion carries. Nobody knows what the motion was.',
  wallColor: 0x524e47,
  accentTiles: 0x3d3a35,
  boss: 'cab',
  signs: ['QUORUM REACHED. UNFORTUNATELY. (Stamp → podium. Make it look complete.)'],
  rows: [
    blank(W4),
    blank(W4),
    blank(W4),
    blank(W4),
    blank(W4),
    blank(W4),
    r(W4, [21, '=====']),
    blank(W4),
    r(W4, [13, '====='], [29, '=====']),
    r(W4, [2, 'S'], [6, '!'], [48, 'E']),
    ground(W4),
    ground(W4),
  ],
};

// ── 5 · THE EXCEL DOCUMENTATION SWAMP ────────────────────────────────
const W5 = 112;
const L5: LevelDef = {
  id: 'swamp',
  num: 5,
  name: 'The Excel Documentation Swamp',
  clause: 'NOTICE §6 — DOCUMENTATION REQUIREMENTS',
  memo: 'All documentation lives in pncli_tracking_v3_FINAL_v2_USE_THIS_ONE.xlsx,\nor in SharePoint (requires IE compatibility mode),\nor in Confluence pages marked "Draft - DO NOT USE."\n\nSearch returns results from 2016. This is a known issue.',
  quip: 'This fog is just IE compatibility mode. Codex is locked in a cell nobody can find — search is broken by design.',
  outro: 'Documentation updated. Marked "Draft - DO NOT USE." Naturally.',
  tool: 'codex',
  toolQuip: '"Cell $M$1048576. NOBODY scrolls down here." — REFACTOR BEAM acquired! Press BEAM (X) to turn paperwork into platforms.',
  fog: { color: 0x9a9588, near: 5, far: 24 },
  wallColor: 0x847f72,
  signs: [
    'pncli_tracking_v3_FINAL_v2_USE_THIS_ONE.xlsx (do not touch the stacks)',
    'SEARCH RESULTS: 1 of 3,406 — last updated 2016',
    'This page intentionally marked Draft - DO NOT USE',
    'BLOCKED BY PAPERWORK? BEAM (X) refactors blockers into infrastructure.',
    'Export to Excel, import to the approved tool. It cannot connect. Known issue.',
  ],
  rows: [
    blank(W5),
    blank(W5),
    blank(W5),
    blank(W5),
    r(W5, [44, '+']),
    blank(W5),
    r(W5, [57, '+'], [98, '%%']),
    r(W5, [36, 'W'], [43, '=='], [72, '%%'], [84, 'W'], [98, '%%']),
    r(W5, [39, '=='], [72, '%%'], [98, '%%']),
    r(W5, [2, 'S'], [5, '!'], [12, '%'], [18, 'G'], [24, '!'], [30, 'C'], [40, '^^^^^^'], [52, '!'], [56, 'G'], [62, 'T'], [68, '!'], [72, '%%'], [90, '!'], [94, 'C'], [98, '%%'], [109, 'E']),
    ground(W5, [74, 78], [100, 106]),
    ground(W5, [74, 78], [100, 106]),
  ],
};

// ── 6 · FOUR ENVIRONMENTS, ZERO CONFIDENCE ───────────────────────────
const W6 = 124;
const L6: LevelDef = {
  id: 'environments',
  num: 6,
  name: 'Four Environments, Zero Confidence',
  clause: 'NOTICE §12 — ENVIRONMENT COMPLIANCE',
  memo: 'Testing shall proceed through RND (no useful data permitted),\nUAT (also restricted, despite the name), QA (does not match production),\nand PROD — of which there are two (2). Identical. Unexplainable.\n\nDORA metrics place this organization in a tier below Low.\nThe researchers left it blank.',
  quip: 'Four environments and the only one with real data is the incident channel.',
  outro: 'Deployed through all four environments. Confidence achieved: zero. Shipping anyway.',
  wallColor: 0x6d7568,
  accentTiles: 0x5f7a5a,
  signs: [
    'ENV: RND — realistic data is strictly prohibited (so is realistic flooring)',
    'ENV: UAT — users do not test here. Nobody knows what UAT is for.',
    'ENV: QA — matches production in name only',
    'ENV: PROD (1) — there are two of these. Do not ask why.',
    'ENV: PROD (2) — see PROD (1). Or don\'t. They\'re identical.',
  ],
  rows: [
    blank(W6),
    blank(W6),
    blank(W6),
    blank(W6),
    blank(W6),
    r(W6, [29, '##'], [46, '+'], [60, '##'], [91, '##']),
    r(W6, [29, '##'], [60, '##'], [91, '##']),
    r(W6, [25, '=='], [29, '##'], [42, 'W'], [56, '=='], [60, '##'], [87, '=='], [91, '##'], [118, '+']),
    r(W6, [11, '=='], [16, '=='], [21, '=='], [29, '##'], [38, '==='], [48, 'W'], [60, '##'], [70, '=='], [91, '##']),
    r(W6, [2, 'S'], [6, '!'], [26, 'C'], [29, '##'], [34, '!'], [52, 'G'], [55, 'C'], [60, '##'], [65, '!'], [69, '^^^^^'], [78, 'G'], [82, 'A'], [85, 'C'], [91, '##'], [95, '%%'], [99, '!'], [102, 'G'], [105, 'A'], [111, '!'], [114, 'G'], [117, 'A'], [121, 'E']),
    ground(W6, [10, 24]),
    ground(W6, [10, 24]),
  ],
};

// ── 7 · THE TOOLING APPROVAL VAULT ───────────────────────────────────
const W7 = 112;
const L7: LevelDef = {
  id: 'vault',
  num: 7,
  name: 'The Tooling Approval Vault',
  clause: 'NOTICE §15 — TOOLING APPROVALS',
  memo: 'Tools are approved per version. By the time a version is approved,\nit has been superseded at least twice.\n\nEngineers shall remain a minimum of eighteen (18) months\nbehind the current state of the art. This is called "stability."',
  quip: 'The vault approves tools after they\'re obsolete. Claude Code is in there, still waiting on v0.2 approval.',
  outro: 'Vault emptied. The approved-version list has marked itself obsolete.',
  wallColor: 0x5e6167,
  accentTiles: 0x4a5568,
  tool: 'claude',
  toolQuip: '"v0.2 was approved today. I\'m on v3. Let\'s go." — AGENTIC DASH acquired! Press DASH (Shift) to blast through Security Bots.',
  signs: [
    'APPROVED VERSIONS: v0.2 (current: v3.1)',
    'Your tool request has been approved! It no longer exists.',
    'STABILITY = eighteen months behind the state of the art',
    'SECURITY CHECKPOINT AHEAD — clearance takes 45 business days. Or one DASH.',
    'The vault door was a metaphor. Also, a door.',
  ],
  rows: [
    blank(W7),
    blank(W7),
    blank(W7),
    blank(W7),
    r(W7, [74, '%%']),
    r(W7, [74, '%%']),
    r(W7, [18, '%%'], [74, '%%']),
    r(W7, [18, '%%'], [40, '+'], [54, 'W'], [71, '+'], [74, '%%'], [87, '#########################']),
    r(W7, [18, '%%'], [74, '%%']),
    r(W7, [2, 'S'], [8, 'G'], [12, '!'], [18, '%%'], [21, '^^^'], [30, 'A'], [34, '!'], [38, 'C'], [58, 'G'], [62, 'A'], [66, '!'], [70, 'C'], [74, '%%'], [88, '!'], [91, 'T'], [97, 'B'], [100, '^^'], [103, 'B'], [106, '!'], [109, 'E']),
    ground(W7, [44, 50], [76, 82]),
    ground(W7, [44, 50], [76, 82]),
  ],
};

// ── 8 · THE STEERING COMMITTEE (final boss) ──────────────────────────
const W8 = 56;
const L8: LevelDef = {
  id: 'steering',
  num: 8,
  name: 'Final Boss: The Steering Committee',
  clause: 'NOTICE §16 — OVERSIGHT & APPROVAL GOVERNANCE',
  memo: 'You now face the fused form of the Waterfall Overlord,\nthe Change Advisory Board, and the Quarterly Review.\n\nThe committee includes a rotating seat for someone who joined late,\nmuted themselves immediately, and has not been seen since.\n\nSTOMP THE HEAD when the committee leans in to review you.\nUse everything they locked away.',
  quip: 'One committee to end them all. Copilot, Codex, Claude — let\'s ship it.',
  outro: 'The boring era is over.',
  wallColor: 0x474439,
  accentTiles: 0x6b3b32,
  boss: 'steering',
  signs: ['FINAL AGENDA ITEM: you. (Stomp the head when it leans in. Beam the paperwork. Dash the field.)'],
  rows: [
    blank(W8),
    blank(W8),
    blank(W8),
    blank(W8),
    r(W8, [32, '%%%']),
    r(W8, [24, '==='], [32, '%%%']),
    r(W8, [32, '%%%']),
    r(W8, [32, '%%%']),
    r(W8, [16, '===']),
    r(W8, [2, 'S'], [6, '!'], [53, 'E']),
    ground(W8),
    ground(W8),
  ],
};

export const LEVELS: LevelDef[] = [L1, L2, L3, L4, L5, L6, L7, L8];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);

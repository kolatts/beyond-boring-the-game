// Level definitions. Maps are ASCII, top row first.
// Legend:  # solid   = one-way desk   ^ shredder teeth   % paperwork (hurts; beam converts)
//          S spawn   E exit   C checkpoint(coffee machine)   T tool cage   + coffee(heal)
//          G paperwork golem   A architect elite   B security bot   W meeting wraith
//          ! compliance signage (text from `signs`, in left-to-right order)

import type { ToolId } from './const';

export interface LevelDef {
  id: string;
  num: number;
  name: string;
  clause: string;
  memo: string;
  quip: string;   // Brilliant, on arrival
  outro: string;  // Brilliant, on completion
  rows: string[];
  signs: string[];
  tool?: ToolId;
  toolQuip?: string;
  boss?: 'cab' | 'steering';
  wallColor?: number;
  accentTiles?: number;
  fog?: { color: number; near: number; far: number };
}

export const LEVELS: LevelDef[] = [
  // ── 1 · THE STAND-UP LOOP ────────────────────────────────────────────
  {
    id: 'standup',
    num: 1,
    name: 'The Stand-Up Loop',
    clause: 'NOTICE §1 — MANDATORY STAND-UP PARTICIPATION',
    memo: 'The daily stand-up is strictly time-boxed to fifteen (15) minutes.\nThe stand-up will run forty-five (45) minutes.\n\nBlockers may not be discussed. Schedule a separate meeting.',
    quip: 'Minute 44 of the 15-minute stand-up. I\'m leaving through the side door.',
    outro: '"Quick follow-up" declined. Forever.',
    signs: [
      'AGENDA: (1) what you did (2) what you will do (3) nothing else',
      'BLOCKERS? Great. Schedule a separate meeting to discuss.',
      'REMINDER: attendance is recorded. Enthusiasm is recorded separately.',
      'This meeting could not have been an email. Emails end.',
      'SIDE DOOR → unauthorized. Perfect.',
    ],
    rows: [
      '                                                                                                    ',
      '                                                                                                    ',
      '                                                                                                    ',
      '                                                                                                    ',
      '                                                  +                                                 ',
      '                                                 ===                                                ',
      '                                +                                        ==                         ',
      '                    ===        ===                          ==                    ==                ',
      '                                                                                                    ',
      ' S  !       !        G         !         C        G       !        ^^^       G      !          E    ',
      '#############################################################################################   ####',
      '#############################################################################################   ####',
    ],
  },

  // ── 2 · JIRA TICKET TO REQUEST A JIRA TICKET ─────────────────────────
  {
    id: 'jira',
    num: 2,
    name: 'Jira Ticket to Request a Jira Ticket',
    clause: 'NOTICE §3 — JIRA TICKET REQUIREMENT',
    memo: 'Before running any command in a non-local environment, your team must\nfirst raise a Jira ticket requesting permission to raise a Jira ticket.\n\nApproval chain for --force: the CCO, the VP of Engineering,\ntwo (2) independent auditors, and your mother.',
    quip: 'The ticket to request a ticket got rejected for missing a ticket. Copilot\'s in here somewhere.',
    outro: 'Ticket closed as WON\'T FIX. The fix: leaving.',
    tool: 'copilot',
    toolQuip: 'COPILOT: "I\'ve been approved for eight months. Approved to do NOTHING." — Autocomplete Jump acquired. Press JUMP again mid-air.',
    signs: [
      'PN-1024: Request permission to file PN-1025',
      'PN-1025: Request permission to request PN-1024. See PN-1024.',
      'STATUS: BLOCKED (blocked by: STATUS)',
      'Your --force flag requires your mother\'s written approval.',
      'This wall was approved. The way around it was not.',
    ],
    rows: [
      '                                                                                                              ',
      '                                                                                                              ',
      '                                                                                                              ',
      '                                                            +                                       ####      ',
      '                                            ==             ===                                      ####      ',
      '                                    ==            ==                    ==        ==                ####      ',
      '                          ##                                    ##                        +         ####      ',
      '                   ==     ##            G                       ##            G   ==               #####      ',
      '                          ##     !                    !         ##                          !       ####  E   ',
      ' S   !     G      ==      ##          C      A                  ##   C        A        T    !      ########## ',
      '######################  ######################################  ##################################  ##########',
      '######################  ######################################  ##################################  ##########',
    ],
  },

  // ── 3 · THE PERMIT TIERS ─────────────────────────────────────────────
  {
    id: 'permits',
    num: 3,
    name: 'The Permit Tiers',
    clause: 'NOTICE §4 — CHANGE ADVISORY BOARD REVIEW',
    memo: 'All changes require a permit: STANDARD (10 business days),\nELEVATED (20), COMPLEX (30), or SIGNIFICANT (45).\n\nPermit tier is determined by a committee that meets quarterly\nto decide when to meet.',
    quip: 'Four permit tiers between me and the CAB. Autocomplete Jump, don\'t fail me now.',
    outro: 'All four permits acquired. None of them checked.',
    signs: [
      'TIER: STANDARD — allow 10 business days',
      'TIER: ELEVATED — allow 20 business days. The days are not consecutive.',
      'TIER: COMPLEX — allow 30 business days and a sacrifice',
      'TIER: SIGNIFICANT — allow 45 business days. Seasons will change.',
      'CAB CHAMBER AHEAD. Dress code: paperwork.',
    ],
    rows: [
      '                                                                                                                        ',
      '                                                                                                                        ',
      '                              ##                            ##                             ##                           ',
      '                              ##            +               ##            ==     +         ##          ==               ',
      '                        ==    ##           ===              ##     ==            ==        ##    ==          ==         ',
      '                              ##                    ==      ##                             ##                       ==  ',
      '                 ==           ##      ==                    ##          ^^^^         ==    ##       W                  ',
      '                              ##                            ##                             ##             W            ',
      '        !                     ##  !          A              ##   !    G      G             ##   !     A          !     ',
      ' S           G         C     ###       C            ==     ###        C           A       ###      C          A      E ',
      '#####################   #############################   ####################################   #######################',
      '#####################   #############################   ####################################   #######################',
    ],
  },

  // ── 4 · CHANGE ADVISORY BOARD (mini-boss) ────────────────────────────
  {
    id: 'cab',
    num: 4,
    name: 'The Change Advisory Board',
    clause: 'NOTICE §4 — CAB, CONVENED',
    memo: 'The Board will now vote on your change.\nThe Board consists of twelve members. None agree. All object.\n\nRemember: CAB does not approve software.\nCAB approves paperwork about software.',
    quip: 'Twelve silhouettes, one vote each, zero agreement. I just need the paperwork to LOOK complete.',
    outro: 'Motion carries. Nobody knows what the motion was.',
    boss: 'cab',
    signs: ['QUORUM REACHED. UNFORTUNATELY.'],
    rows: [
      '                                                  ',
      '                                                  ',
      '                                                  ',
      '                                                  ',
      '                                                  ',
      '           ==            ==            ==         ',
      '                                                  ',
      '      ==          ==            ==          ==    ',
      '                                                  ',
      ' S       !                                     E  ',
      '##################################################',
      '##################################################',
    ],
  },

  // ── 5 · THE EXCEL DOCUMENTATION SWAMP ────────────────────────────────
  {
    id: 'swamp',
    num: 5,
    name: 'The Excel Documentation Swamp',
    clause: 'NOTICE §6 — DOCUMENTATION REQUIREMENTS',
    memo: 'All documentation lives in pncli_tracking_v3_FINAL_v2_USE_THIS_ONE.xlsx,\nor in SharePoint (requires IE compatibility mode),\nor in Confluence pages marked "Draft - DO NOT USE."\n\nSearch returns results from 2016. This is a known issue.',
    quip: 'The fog is just IE compatibility mode. Codex is locked in a cell nobody can find — search is broken by design.',
    outro: 'Documentation updated. Marked "Draft - DO NOT USE." Naturally.',
    tool: 'codex',
    toolQuip: 'CODEX: "Cell $M$1048576. NOBODY scrolls down here." — Refactor Beam acquired. Press BEAM (X) to turn paperwork into platforms.',
    fog: { color: 0x9a9588, near: 6, far: 26 },
    wallColor: 0x847f72,
    signs: [
      'pncli_tracking_v3_FINAL_v2_USE_THIS_ONE.xlsx (do not use)',
      'SEARCH RESULTS: 1 of 3,406 — last updated 2016',
      'This page intentionally marked Draft - DO NOT USE',
      'Export to Excel, then import to the approved tool. It cannot connect. Known issue.',
      'REFACTOR THE PAPERWORK. It always wanted to be load-bearing.',
    ],
    rows: [
      '                                                                                                              ',
      '                                                                                                              ',
      '                                                                                                              ',
      '              %                                                                                               ',
      '              %                        +                                                                      ',
      '              %          ==           ===            %                  ==                                    ',
      '              %                                       %                        %%                             ',
      '        ==    %    ==            W          ==        %     ==    ==          %%      %%                      ',
      '              %                                       %                       %%      %%       %%             ',
      ' S   !        %        G        !     C     W         %   !     T      C  !   %%      %%       %%    W    E   ',
      '###################################################   ###########################   ####   #################',
      '###################################################   ###########################   ####   #################',
    ],
  },

  // ── 6 · FOUR ENVIRONMENTS, ZERO CONFIDENCE ───────────────────────────
  {
    id: 'environments',
    num: 6,
    name: 'Four Environments, Zero Confidence',
    clause: 'NOTICE §12 — ENVIRONMENT COMPLIANCE',
    memo: 'Testing shall proceed through RND (no useful data permitted),\nUAT (also restricted, despite the name), QA (does not match production),\nand PROD — of which there are two (2). Identical. Unexplainable.\n\nDORA metrics place this organization in a tier below Low.\nThe researchers left it blank.',
    quip: 'Four environments and the only one with real data is the incident channel.',
    outro: 'Deployed through all four environments. Confidence achieved: zero. Shipping anyway.',
    signs: [
      'ENV: RND — realistic data is strictly prohibited',
      'ENV: UAT — users do not test here. Nobody knows what UAT is for.',
      'ENV: QA — matches production in name only',
      'ENV: PROD — there are two of these. Do not ask why.',
      'ENV: PROD (2) — see PROD (1). Or don\'t. They\'re identical.',
    ],
    rows: [
      '                                                                                                                        ',
      '                                                                                                                        ',
      '                              ##                                  ##                          ##                        ',
      '                              ##             +                    ##                          ##          +             ',
      '                       ==     ##            ===        ==        ##          %%              ##      ==                ',
      '                              ##                                  ##          %%      ==      ##                   ==   ',
      '              ==              ##      ==          W               ##    ==    %%              ##   G       G            ',
      '                              ##                        W         ##          %%              ##                        ',
      '       !                      ##   !       G                     ##   !      %%          !   ##       A          !     ',
      ' S          G          C     ###        ==      C        A      ###     C    %%    A        ###   C     ^^^^         E ',
      '######################   ###########################   ####################   ################   ####################',
      '######################   ###########################   ####################   ################   ####################',
    ],
  },

  // ── 7 · THE TOOLING APPROVAL VAULT ───────────────────────────────────
  {
    id: 'vault',
    num: 7,
    name: 'The Tooling Approval Vault',
    clause: 'NOTICE §15 — TOOLING APPROVALS',
    memo: 'Tools are approved per version. By the time a version is approved,\nit has been superseded at least twice.\n\nEngineers shall remain a minimum of eighteen (18) months\nbehind the current state of the art. This is called "stability."',
    quip: 'The vault approves tools after they\'re obsolete. Claude Code is in there, still waiting on v0.2 approval.',
    outro: 'Vault emptied. The approved version list has been marked obsolete. By itself.',
    tool: 'claude',
    toolQuip: 'CLAUDE CODE: "v0.2 was approved today. I\'m on v3. Let\'s go." — Agentic Dash acquired. Press DASH (Shift) to blast through Security Bots.',
    signs: [
      'APPROVED VERSIONS: v0.2 (current: v3.1)',
      'Your tool request has been approved! It no longer exists.',
      'STABILITY = eighteen months behind the state of the art',
      'SECURITY CHECKPOINT AHEAD — approved personnel only. Approval takes 45 days.',
      'The vault door is a metaphor. Also a door.',
    ],
    rows: [
      '                                                                                                              ',
      '                                                                                                              ',
      '                  %%                                                                                          ',
      '                  %%              +                        %%                                                 ',
      '                  %%             ===              ==       %%        ==                                       ',
      '                  %%                       ==              %%               ==                                ',
      '            ==    %%     ==                                %%    ==                                           ',
      '                  %%              W                 G      %%                  W                              ',
      '        !         %%       !                A              %%   !       !                 !                   ',
      ' S   G            %%             C                  A      %%      C        T         B       B          E    ',
      '#################################################   #########################################################',
      '#################################################   #########################################################',
    ],
  },

  // ── 8 · THE STEERING COMMITTEE (final boss) ──────────────────────────
  {
    id: 'steering',
    num: 8,
    name: 'Final Boss: The Steering Committee',
    clause: 'NOTICE §16 — OVERSIGHT & APPROVAL GOVERNANCE',
    memo: 'You now face the fused form of the Waterfall Overlord,\nthe Change Advisory Board, and the Quarterly Review.\n\nThe committee includes a rotating seat for someone who joined late,\nmuted themselves immediately, and has not been seen since.\n\nUse everything they locked away.',
    quip: 'One committee to end them all. Copilot, Codex, Claude — let\'s ship it.',
    outro: 'CAB does not approve software. CAB approves paperwork about software. — Noted. SHIPPED ANYWAY.',
    boss: 'steering',
    signs: ['FINAL AGENDA ITEM: you.'],
    rows: [
      '                                                        ',
      '                                                        ',
      '                                                        ',
      '                                                        ',
      '                                                        ',
      '        ==                                              ',
      '                 ==                 ==                  ',
      '                          ==                            ',
      '                                                        ',
      ' S    !                                              E  ',
      '########################################################',
      '########################################################',
    ],
  },
];

export const levelById = (id: string): LevelDef | undefined => LEVELS.find((l) => l.id === id);

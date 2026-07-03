#!/usr/bin/env bash
# Usage: run-level.sh <levelId> [maxSec] [tools]
# tools = comma list the player would have entering this level, e.g. copilot,codex
# Restarts the playwright browser, seeds the save, injects the autoplay bot,
# runs one level, polls until done, prints the JSON result.
set -u
LEVEL="${1:?level id}"
MAXSEC="${2:-110}"
TOOLS="${3:-}"

playwright-cli kill-all >/dev/null 2>&1
sleep 1
playwright-cli open "http://localhost:5199/beyond-boring-the-game/?level=standup" >/dev/null 2>&1
playwright-cli resize 1280 720 >/dev/null 2>&1
TOOLS_JSON=$(echo "$TOOLS" | awk -F, '{out=""; for(i=1;i<=NF;i++) if($i!="") out=out (out==""?"":",") "\"" $i "\""; print "[" out "]"}')
playwright-cli --raw eval "(() => { localStorage.setItem('bbti-save-v1', JSON.stringify({version:1, completed:[], tools:$TOOLS_JSON, lastLevel:null})); return 'seeded'; })()" >/dev/null 2>&1
playwright-cli --raw eval "fetch('playtest/bot.js').then(r=>r.text()).then(t=>{(0,eval)(t); return window.__botRun('$LEVEL', $MAXSEC)})" >/dev/null 2>&1

deadline=$((SECONDS + MAXSEC + 30))
while [ $SECONDS -lt $deadline ]; do
  sleep 6
  res=$(playwright-cli --raw eval "JSON.stringify(window.__botDone)" 2>/dev/null | tail -1)
  if [ -n "$res" ] && [ "$res" != '"null"' ] && [ "$res" != "null" ] && echo "$res" | grep -q ok; then
    echo "RESULT $LEVEL: $res"
    exit 0
  fi
done
echo "RESULT $LEVEL: TIMEOUT (no bot result)"
exit 1

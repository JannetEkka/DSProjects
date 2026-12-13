#!/usr/bin/env bash
# SessionStart hook: shows Jannet each open reminder until its last day (IST).
# One reminder per line below: [first day..]last day to show it (YYYY-MM-DD) | text.
# A first day is optional: 2026-11-29..2026-12-06|text shows from Nov 29 to Dec 6.
# Delete a line once it's done.
today=$(TZ=Asia/Kolkata date +%F)
msgs=()
while IFS='|' read -r until text; do
  [[ -z "$until" || "$until" == \#* ]] && continue
  from=""
  if [[ "$until" == *..* ]]; then from=${until%%..*}; until=${until##*..}; fi
  [[ -n "$from" && "$today" < "$from" ]] && continue
  [[ "$today" > "$until" ]] && continue
  msgs+=("$text")
done <<'EOF'
2026-12-14..2026-12-16|Abhi AI: follow up with the ISL signers (AYJNISHD Kolkata 033-2531 0507, Anwesha WhatsApp +91 90383 44453) and ISLRTC; confirm-by date Dec 15. Contacts and plan in hackathons/adaption-challenge/outreach.md.
EOF
((${#msgs[@]})) || exit 0
printf '%s\n' "${msgs[@]}" | jq -Rs '{
  systemMessage: ("Reminder: " + (rtrimstr("\n") | gsub("\n"; " | "))),
  hookSpecificOutput: {
    hookEventName: "SessionStart",
    additionalContext: ("Open reminders for Jannet. Mention them in your first reply. Do not check the pages yourself; Jannet checks them.\n" + .)
  }
}'

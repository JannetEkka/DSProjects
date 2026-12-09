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
2026-12-01..2026-12-07|HackCulture Adaptive Challenge: details go live Dec 1. Paste the event page (rules, dates, team size, prizes) into a session so it goes into hackathons/november-2026.md.
2026-12-08..2026-12-31|Indian Bank: digital access on the savings account linked to the education loan is blocked. Jannet emailed the Strand Road branch on 12-06 and sends a follow-up every day until they reply. Ask whether they replied; if not, give her the short follow-up to send in the same thread. From 12-16, also forward it to the nodal officer; from 01-05 the RBI Ombudsman (cms.rbi.org.in) is open. Remove this line once access is restored.
EOF
((${#msgs[@]})) || exit 0
printf '%s\n' "${msgs[@]}" | jq -Rs '{
  systemMessage: ("Reminder: " + (rtrimstr("\n") | gsub("\n"; " | "))),
  hookSpecificOutput: {
    hookEventName: "SessionStart",
    additionalContext: ("Open reminders for Jannet. Mention them in your first reply. Do not check the pages yourself; Jannet checks them.\n" + .)
  }
}'

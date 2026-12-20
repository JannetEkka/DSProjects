# Spec Drift: measured results

## Offline (no Jira site), 12-20

`cd app && npm run eval`, on the 8 demo stories in `app/src/seed-data.js`. We wrote the stories and labelled which comments really change a requirement before running any checker.

| | Real changes surfaced | False alarms | Planted instruction |
|---|---|---|---|
| Jira alone (nothing flags a comment-only change) | 0 of 6 | 0 | n/a |
| Keyword rules only, through the fixed judge | 4 of 6 | 1 (DEMO-6: "change the button colour", deferred to another ticket) | refused |

Missed by keyword rules: DEMO-2 ("reset links must expire after 30 minutes") and DEMO-7 ("radius filter is 25 km max"). Neither uses a cue word such as "instead" or "drop".

Unit tests (`npm test`, 13 passing) also show that an agent which obeys the planted "ignore later comments" instruction and reports nothing gets UNCHECKED, not CURRENT.

## On the demo site, with the Rovo agent

Not run yet. Fill this in when the 8 stories are checked with **Check with Rovo agent** (one row per story: the verdict shown, which comments it flagged, anything rejected). Until then, the submission claims only the offline numbers above.

| Story | Rovo verdict | Correct changes flagged | False alarms | Notes |
|---|---|---|---|---|
| 1 Checkout | | | | |
| 2 Password reset | | | | |
| 3 Benefits upload | | | | |
| 4 Order export (already folded) | | | | |
| 5 Address autocomplete (planted instruction) | | | | |
| 6 Promo code (false-alarm bait) | | | | |
| 7 Store locator | | | | |
| 8 Newsletter | | | | |

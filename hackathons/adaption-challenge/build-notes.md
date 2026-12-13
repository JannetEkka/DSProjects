# Abhi AI: build notes

Working notes for the build. The code is in `JannetEkka/abhi-ai` (private). Progress: [#154](https://github.com/JannetEkka/DSProjects/issues/154).

## Step 1: ISLRTC word list (12-10, saved 12-13)

- **Found:** ISLRTC's home page links "Dictionary on Google Drive", a public folder of every sign video, named by word. We read only the names and file IDs: 15,463 files; 13,987 English-named videos; **12,385 distinct headwords**. The rest are Hindi-named copies.
- **Everyday words are there:** tomorrow, morning, appointment, doctor, medicine, Monday, after, food, hospital, pain, water, please, sorry, help, numbers 1–21 and more. Missing: "twice" (gloss would say `2 TIME` or similar).
- **Synonym files:** some videos cover two meanings (`I_Me`, `No_Not`, `House_Home`). Splitting names automatically gave wrong signs ("not" → "Average Not Worthy of Praise"), so we keep only exact headwords, numbers, and a hand-checked list of 67 synonyms (`data/aliases.csv`).
- **Fingerspelling:** the dictionary has no A–Z letter videos (only a sign for "alphabet"). Names will show as spelled letters (R-U-M-P-A), marked as fingerspelling. Open: find a letter chart we may use.
- **Can the demo show the videos? Yes, without copying them.** The page streams each video from ISLRTC's own Drive (tested: a direct link plays as video/mp4, and Drive's preview player can be embedded). Streaming from their host lets us offer slow motion and replay.
- **Licence:** the same dictionary is on data.gov.in ("Indian Sign Language Dictionary till January 2024"), and data.gov.in uses the Government Open Data License – India (use with attribution). The portal didn't load from the build machine, so **Jannet checks the licence line on that page**. ISLRTC's website copyright page says not to reproduce site content without permission and to credit the source: we copy no videos and credit ISLRTC on every sign.
- **Optional, for demo day:** ask ISLRTC (by email) whether we may keep a local copy of about 100 signs so the demo works without internet. Not needed for judging.

## Keys

- Adaption: saved through the credential form 12-13, works (read-only calls).
- Hugging Face write token `adaption-challenge`, Kaggle token: still to ask (the form didn't open on 12-13).

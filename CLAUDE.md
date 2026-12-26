# Atlas: notes for Claude

Reply to the owner in Polish, briefly.

## What this is
A small offline web app plus its item base. Items are English grammar (B1/B2).
Printed cards are marked by hand and read with a phone camera.

## Files
- `index.html`, `sw.js`, `manifest.webmanifest`, icons: built app served by GitHub Pages.
- `src/`, `build.py`: app source. `test/`: tests (`test_*.py`, `stress*.py`).
- `bank.enc`: item base and its sources, encrypted. Ask the owner for the passphrase,
  then `ATLAS_PASS=... python3 tools/vault.py unpack` gives `bank/` (git-ignored).
  `bank.enc` uses the original long passphrase; `build.py` takes the app password.
- After a change: run `bank/src/build.py` if items changed (needs `BOOK_TXT`), then `build.py`,
  run the tests, `tools/vault.py pack`, and copy `dist/pwa/.` to the root.
  If only app code changed, `ATLAS_KEEP=1 python3 build.py` reuses the published encrypted base
  (no app password needed); skip `pack`.

## Rules
- Write original sentences. Do not copy sentences from the book.
- Items of one `family` never appear on the same card.
- No names or results of people in this repository. It is public.
- No external network requests in the app. The one exception (owner's request) is the opt-in, end-to-end
  encrypted device sync: `src/sync.js` talking to `server/` (address in `server/url.txt`).
- Neutral file and folder names. The README documents the project (owner's request).
- Never commit the item base or its sources unencrypted, or the passphrase.
- After each stage, add a short entry to `docs/HISTORIA.md` (Polish) and keep README current.
- Ask the owner before a push unless they have allowed it for the current job.

## Status
Built and tested on simulated photos only. Not yet tried on a real phone and printout.

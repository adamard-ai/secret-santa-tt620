# Գաղտնի Ձմեռ պապ — 12.5 AI

Wish tags for our class Secret Santa.
Live at **https://davie2009kh.github.io/secret-santa/**

## How it works

1. Make a character (Kahoot-style avatar), pick interests and gift ideas from the lists, then add a few things in your own words (store links are fine).
2. The site turns your answers into a link. Post it in the class chat from your own account.
3. Your Secret Santa opens the link and sees your tag.

There is no server and no database. The whole tag, avatar included, is packed into the link after `#t=`, so there is nothing anyone could edit on someone else's behalf. The part after `#` never even reaches GitHub. Whoever posts a link from their own account is its owner, and if someone posts a new link, the newest one counts (each tag shows when it was filled in).

## The snowman

`#snowman` shows everyone's avatar packed into a snowman (bottom ball first, then the middle, then the head). Tap a face to open that person's tag.

The snowman reads `people.txt`, which holds one tag link per line. Only people with write access to this repo can change it. To add new tags:

1. Open **https://davie2009kh.github.io/secret-santa/#organizer** (also linked at the bottom of the snowman page).
2. Copy the class chat messages that contain the links and paste them there. The page finds the tag links and ignores everything else.
3. Check the list. When the same name appears twice, the newest tag is ticked; untick anything that shouldn't be there.
4. Press **Պատճենել**, then **Բացել people.txt-ը GitHub-ում**. Replace the whole file with what you copied and press **Commit changes**.

GitHub Pages republishes in about a minute. The organizer page keeps what you last copied on that device, so running it again before the update is live loses nobody.

## Changing the lists

Everything is in `js/data.js` (interests, gifts, colors) and `js/avatar.js` (avatar parts).

- **Only add new items at the end** of `INTERESTS`, `GIFTS`, `COLORS` or any avatar list. Links store positions in these lists, so deleting, reordering or renaming an item makes old links show the wrong thing. Each avatar list can hold at most 16 items.
- Groups (`INTEREST_GROUPS`, `GIFT_GROUPS`) can be renamed or reordered freely.

The class name (12.5 AI) and the budget (5 000–10 000 ֏) are written in `index.html`.

## Run it locally

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Publish

Settings → Pages → Build and deployment → Source: **Deploy from a branch**, Branch: **main**, folder **/ (root)**.

## Credits

- Headings: Galiver Sans by Josen Fonts, free for commercial and personal use (`fonts/Galiver-Sans-LICENSE.txt`).
- Handwriting: Arti by Khajag Apelian for Hamazkayin, free for commercial and personal use (`fonts/Arti-LICENSE.txt`), with Patrick Hand by Patrick Wagesreiter for Latin letters, SIL Open Font License 1.1 (`fonts/Patrick-Hand-OFL.txt`).
- Text: Noto Sans Armenian and Noto Serif Armenian, SIL Open Font License 1.1 (`fonts/OFL.txt`).
- QR codes: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT license (`js/qrcode.js`).

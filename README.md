# Գաղտնի Ձմեռ պապ — 12.5 AI

Wish tags for our class Secret Santa.
Live at **https://davie2009kh.github.io/secret-santa/**

## How it works

1. Make a character (Kahoot-style avatar), pick interests and gift ideas from the lists, then add a few things in your own words (store links are fine).
2. Press "Ստեղծել պիտակը". The tag is added to the class snowman automatically; nobody has to post links.
3. Your Secret Santa finds you on the snowman (`#snowman`) and taps your face to see your tag.

The whole tag, avatar included, is packed into a short code (`#t=…`). The site sends that code to a Google Form, which saves it as a row in a Google Sheet. The sheet is published as CSV and the snowman reads it.

### Who can change a tag

Each browser makes its own secret key the first time it sends a tag, and signs every tag it sends. The first browser to use a name owns that name: rows with the same name from any other browser are ignored, and that person is asked to add the first letter of their surname. So a tag can only be updated from the phone or computer that made it.

### Organizer

The responses sheet is "Secret Santa 12.5 AI tags" in the organizer's Google Drive (linked to the form "Secret Santa 12.5 AI tags"). To remove a tag (a troll, a test), delete its row in the sheet. Changes reach the snowman within a few minutes.

The form, sheet and CSV addresses are at the top of `js/board.js`.

## Changing the lists

Everything is in `js/data.js` (interests, gifts, colors) and `js/avatar.js` (avatar parts).

- **Only add new items at the end** of `INTERESTS`, `GIFTS`, `COLORS` or any avatar list. Links store positions in these lists, so deleting, reordering or renaming an item makes old links show the wrong thing. Each avatar list can hold at most 16 items.
- Groups (`INTEREST_GROUPS`, `GIFT_GROUPS`) can be renamed or reordered freely, but keep their keys (`games`, `music`, …): links store them for the "Այլ՝ գրիր ինքդ" texts.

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

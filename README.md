# Գաղտնի Ձմեռ պապ — 12.5 AI

Wish tags for our class Secret Santa.
Live at **https://davie2009kh.github.io/secret-santa/**

## How it works

1. Pick interests and gift ideas from the lists, then add a few things in your own words (store links are fine).
2. The site turns your answers into a link. Post it in the class chat from your own account.
3. Your Secret Santa opens the link and sees your tag.

There is no server and no database. The whole tag is packed into the link, after `#t=`, so there is nothing anyone could edit on someone else's behalf. The part after `#` never even reaches GitHub. Whoever posts a link from their own account is its owner, and if someone posts a new link, the newest one counts (each tag shows when it was filled in).

## Changing the lists

Everything is in `js/data.js`.

- **Only add new items at the end** of `INTERESTS`, `GIFTS` or `COLORS`. Links store positions in these lists, so deleting, reordering or renaming an item makes old links show the wrong thing.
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

- Fonts: Noto Sans Armenian and Noto Serif Armenian, SIL Open Font License 1.1 (`fonts/OFL.txt`).
- QR codes: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT license (`js/qrcode.js`).

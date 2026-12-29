# api-sim brand

The sheet every design and image brief of api-sim reads first (contexts/media/brand/sheet.yaml, read-first.yaml). It is the app's own: edit it.
Name a colour by its token, never by a value.

## Name

- Product name: api-sim, always in lower case with the hyphen, also at the start of a sentence.
- Spoken as: "api-sim" in both languages; what it is in one line: "công cụ test API và webhook" / "a tool to test APIs and webhooks".
- The five vendors are named in plain text with their own logo beside the name, on every screen, the permission screens too (the owner, 2026-12-29). A logo keeps its owner's shape and
  colours and is never redrawn, never put into an illustration and never stands where the api-sim logo stands. Their typefaces and page designs are not copied.
- The logo: a solid cube, and behind it the open frame of the same cube: the real thing and its stand-in. `logo.svg` from 20 px up, `logo-small.svg` below; before the name, never without it
  except as the browser icon.

## Brand colour tokens

The tokens are the app's own, in its theme file `fe/apps/web/src/modules/brand/brand.css`. List the names only.

| role | token | use |
|---|---|---|
| brand | `--accent`, `--accent-foreground` | the one brand colour, a clear blue: the primary action, the selected place, the accent of an illustration |
| brand, soft | `--info-soft`, `--info-soft-foreground` | the soft tint and its foreground, for a surface held by the brand |
| neutral | `--surface`, `--surface-secondary`, `--border`, `--muted` | the greys of the Grammar; an illustration adds the light tints of the brand blue to them |

The owner decides them; a ruling that changes one is written here, in this file, and nowhere else.

## Voice and tone

- Voice: a colleague who set the test bench up and tells you which switch to press.
- Tone: short, exact, calm; never a sales pitch, never a joke at the reader's cost, never "the best" or "the first".
- The reader is addressed as: "bạn" in Vietnamese, "you" in English.
- Language of the copy: Vietnamese and English, both complete. API names, field names and header names stay as the vendor writes them.

# api-sim brand

The sheet every design and image brief of api-sim reads first (contexts/media/brand/sheet.yaml, read-first.yaml). It is the app's own: edit it.
Name a colour by its token, never by a value.

## Name

- Product name: api-sim, always in lower case with the hyphen, also at the start of a sentence.
- Spoken as: "api-sim" in both languages; what it is in one line: "công cụ test API và webhook" / "a tool to test APIs and webhooks".
- The five vendors are named in plain text. Their logos, typefaces and colours are never drawn as if they were ours or theirs.

## Brand colour tokens

The tokens are the app's own, in its theme file `fe/apps/web/src/modules/brand/brand.css`. List the names only.

| role | token | use |
|---|---|---|
| brand | `--accent`, `--accent-foreground` | the one brand colour, a deep teal: the primary action, the selected place, the accent of an illustration |
| brand, soft | `--info-soft`, `--info-soft-foreground` | the soft tint and its foreground, for a surface held by the brand |
| neutral | `--surface`, `--surface-secondary`, `--border`, `--muted` | the greys of the Grammar; an illustration adds warm cream and light card-brown to them |

The owner decides them; a ruling that changes one is written here, in this file, and nowhere else.

## Voice and tone

- Voice: a colleague who set the test bench up and tells you which switch to press.
- Tone: short, exact, calm; never a sales pitch, never a joke at the reader's cost, never "the best" or "the first".
- The reader is addressed as: "bạn" in Vietnamese, "you" in English.
- Language of the copy: Vietnamese and English, both complete. API names, field names and header names stay as the vendor writes them.

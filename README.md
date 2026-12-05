# Toolnest

Less busywork. More possibility.

Toolnest is a small, everyday toolkit that lives in your browser. 371 free tools for images, PDFs, data, code, text, design, files, business, social, security and media — everything in one place, so you can get a small task done and move on with your day.

No sign-up. No uploads. Just get it done.

The catalogue used to list 547 separate tools; many were one-button variants of the same job, so they were consolidated into 371 fuller tools — one Image Converter instead of ten format pairs, one Case Converter instead of eleven single-case tools, and so on. Old links still work: every former tool opens its workbench with the right option already selected.

## How it works

Open `index.html` in any modern browser and start typing what you need to do — "compress image", "merge PDFs", "format JSON" — or press Cmd/Ctrl+K to search all 371 tools.

You can also drop a file anywhere on the page. Toolnest looks at the file and points you to the tools that work with it. Your files stay on your device the whole time; nothing is sent anywhere.

## What you can do here

- **Images** — compress, resize, convert, crop, rotate, add filters and watermarks, pull out colours, and more.
- **PDFs** — merge, split, compress, rotate, extract text, protect and convert.
- **Text & Data** — count words, change case, clean up lines, sort and filter CSVs, format and check JSON, and compare files.
- **Developer** — encode and decode, hash, format code, generate UUIDs and passwords, check a JWT, test a regex.
- **Design & Business** — pick colours, make a palette or gradient, build an invoice, a quote or a receipt.
- **Security & Media** — check a password, generate keys, trim audio, convert video, make a GIF.

There is a full directory of all 371 tools on the All tools page, grouped into 12 categories.

## Privacy, by design

- Your files never leave your device.
- There is no account to create and nothing to install.
- Favourites and recent tools are kept only in your browser session.
- Most of it works offline once the page has loaded.

## Languages

Toolnest is available in 22 languages, including Arabic, English, Spanish, French, German, Hindi, Japanese, Portuguese, Russian, Turkish and Urdu. Arabic and Urdu read right-to-left.

You can switch language from the menu at the top of the page.

## Running it yourself

No build step, no server needed to develop — just open the folder with any static server, or publish it as it is. To run it locally:

```sh
python3 -m http.server
```

then open <http://localhost:8000>.

To put it online with GitHub Pages:

1. Go to Settings → Pages in this repository.
2. Under "Build and deployment", choose **Deploy from a branch**.
3. Pick branch `main` and folder `/ (root)`.
4. Save — your site will be live at `https://<your-username>.github.io/Toolnest/` within a minute or two.

## Project layout

```text
index.html            Small shell: page structure, styles and scripts, nothing else.
assets/
  css/main.css        All styles.
  js/
    data.js           The tool catalogue, categories and directory (371 tools).
    i18n.js           Languages, UI strings and word dictionaries (22 languages).
    app.js            Search, command palette, routing, favourites and recents.
    shared.js         Shared helpers for building tool panels.
    tools-shared.js   Shared engines (images, PDF, audio/video, text/data).
    tools/            One file per category: text, data, developer, utilities,
                      images, pdf, files, design, business, social, security,
                      media — each holds that category's tools.
    scale.js          Localised pages, sitemap and robots downloads.
data/
  tools.json          The 371-tool catalogue as data (same values as data.js).
  i18n/<code>.json    One file per language: UI strings, category names, words.
```

The files under `data/` are the canonical data: the JavaScript data files carry the same values so the app loads synchronously, with no fetch and no build step. A few tools load libraries from a CDN (PDF, ZIP, QR and barcode tools) — those need an internet connection to run, the rest work offline once the page has loaded.

## A few honest notes

A couple of tools have limits, and they say so inside the tool itself — for example, PDF to Text reads the text layer of a PDF, so a scanned page may come back partial, and business documents download as a page you can print to PDF from your browser.

If something does not work the way you expect, open an issue here and describe what you tried — what file, what tool, and what happened.

# FORGE Studio · Thinura Anjana

Portfolio of **Thinura Anjana**: cinematic posters, brand identity, campaigns and UI/UX.
Live at **https://forgestudio.web.lk**

A static site (plain HTML, CSS and JavaScript, no build step) hosted on GitHub Pages.

## Structure

```
/
├── index.html                         Home: the heated mark, selected work, the archive, about, contact
├── resume.html                        Web résumé (prints as a clean paper résumé)
├── joey-mobile-case-study.html        Case 01 · Joey Clothing (UX)
├── vijayism-piece.html                Case 02 · 30 Years of Vijayism (with the hidden-details hunt)
├── seylune-frontend-case-study.html   Case 03 · Seylune (full-stack store)
├── avengers-process.html              Case 04 · Avengers: Doomsday (with the before/after slider)
├── rolex-design.html                  Case 05 · Rolex Day-Date 40
├── forge-identity.html                Case 06 · FORGE Studio identity
├── 404.html                           Branded "page not found"
├── foundry/                           The Foundry: the full collection on one endless wall (see below)
│   ├── index.html, foundry.css, foundry.js
│   ├── data.js                        Every work in the Foundry, in one list
│   ├── img/<part>/<id>/               1600px WebP for the premiere, 400px wall versions in thumb/
│   └── <source folders>/              Your original exports (kept out of git and the zip)
├── tools/foundry-images.js            Prepares new artwork for the Foundry (local only)
├── tools/build-catalogue.js           Refreshes work.json from the site's own data
├── tools/shared/                      Head, nav, menu, contact footer and script tags, written once (see "Working on the site")
├── tools/shared.js                    Writes the shared parts into every page
├── tools/check.js                     The check to run before publishing
├── tools/stamp.js                     Gives stylesheets and scripts a new version stamp
├── assets/
│   ├── css/site.css                   The look of every page (one stylesheet)
│   ├── js/site.js                     What every page does (one script)
│   ├── js/portrait-burn.js            The About portrait burning through its smoked glass (home only)
│   ├── js/forge-motion.js             The motion switch for computers that ask for less motion
│   ├── vendor/paper-shaders/          The hero's heat (Paper Shaders, Apache-2.0), only the files it needs
│   ├── fonts/                         General Sans, plus Instrument Sans and Serif for the Foundry
│   ├── img/                           Optimised WebP images, grouped by project (big posters also have -800 phone copies)
│   │   ├── hero/                      The mark's heat map, prepared once so visitors' computers never do it
│   │   ├── work/                      The six project cards on the home page
│   │   ├── season/                    The seasons (Doomsday, Christmas, New Year): scene layers, glass marks, tab icons, share pictures
│   │   ├── og/                        1200x630 social share cards
│   │   ├── icon-192.png, icon-512.png  Home-screen icons (site.webmanifest)
│   │   └── forge-mark.svg             The FORGE mark (also the favicon)
│   └── video/thanthi-tv-vijayism.mp4  Thanthi TV broadcast clip
├── files/Thinura-Anjana-Resume-2026.pdf
├── favicon.ico, apple-touch-icon.png  The tab icon for older browsers and apps, and the iPhone home-screen icon
├── site.webmanifest                   Name, colours and icons for "Add to Home Screen"
├── CNAME                              Custom domain: forgestudio.web.lk
├── .nojekyll                          Serve files as-is on GitHub Pages
├── robots.txt, sitemap.xml            Search engines
├── llms.txt                           Plain summary of the studio for AI assistants and search tools
├── work.json                          The whole catalogue as data (built by tools/build-catalogue.js)
```

**Kept but no longer used by the pages** (to be tidied later): `assets/css/forge.css`, `forge-fx.css`,
`forge-strike.css`, `forge-mode.css`, `assets/js/forge.js`, `forge-fx.js`, `forge-strike.js`, `forge-sound.js`,
`assets/vendor/` GSAP, ScrollTrigger and Lenis, and the home and work music in `assets/audio/`. The Foundry still
uses `forge-sound.js` and `assets/audio/foundry.mp3`.

## Brand system

| Token | Value |
|---|---|
| Heated Gold | `#FFC247` |
| Ember Orange | `#FF8A00` |
| Forged Steel | `#2B2B2B` |
| Typeface | General Sans (Fontshare) |

Gradients appear only inside the mark, never on body text.

## Libraries and fonts (hosted with the site, nothing to install)

Nothing the pages need is loaded from another company's server (only the visit counter, see "Analytics").

- [Paper Shaders](https://github.com/paper-design/shaders) (Apache-2.0) for the hero's heat, in `assets/vendor/paper-shaders/`
- [General Sans](https://www.fontshare.com/fonts/general-sans) (Fontshare), plus Instrument Sans and Instrument Serif
  (used by the Foundry), in `assets/fonts/`

Everything degrades gracefully: with JavaScript off, without WebGL, or with "reduce motion" turned on, every page
shows its full content as a still layout.

**The motion switch.** Many desktop PCs have Windows "Animation effects" switched off (Settings, Accessibility,
Visual effects), which asks every website for less motion, so those visitors get the still layout. They are offered
the animation back: a small prompt ("Animation is off on this computer. Turn it on") and a footer link on every
page and in the Foundry. The choice is remembered (`forge-motion` in localStorage). It is all in
`assets/js/forge-motion.js`, with the first check in each page's `<head>` script (the shared `head` part).
Computers that allow motion never see any of it.

## The look

One idea throughout: smoked glass and heat. Everything below is in `assets/css/site.css` and `assets/js/site.js`
unless a page is named.

- **The bar:** a full-width bar of smoked glass with a fine grain; a bead of heat travels along its lower edge as
  the page scrolls. On phones the same glass drops down to fill the screen as the menu.
- **Gold glass buttons:** on hover the glass lifts a pixel, heat rises inside it, a band of light crosses it and
  the arrow steps ahead.
- **The dot plate:** faint dots on the mark's 30-degree lattice sit behind every page, with three slow pools of light
  drifting under them on their own. They pause while the page scrolls, so scrolling stays smooth on slow computers.
- **Scroll reveals:** headings rise out of their own slots line by line under a pass of gold heat; section labels
  open on the mark's slant; text rises in; pictures in glass frames tip up from lying back with an orange glow that
  cools ("quenched"). Words in the closing statements light up one by one as they are read.
- **Home page:** the mark heats up in the hero (Paper Shaders' heatmap on a heat map prepared offline) over a live
  dot lattice; on a first visit the title is struck in letter by letter; the archive's two poster rows drift and pull
  against each other as you scroll; the About portrait burns through smoked glass (`portrait-burn.js`, WebGL, plain
  reveal without it); the signature writes itself in hot gold.
- **One detail per case study** (in each page's own script): Joey's four audit stamps and the drag rail of twelve
  screens; Vijayism's hidden-details hunt and the ON AIR lamp; Seylune's browser window that types its own address;
  Avengers' 27 and 27-to-12 counts and the self-demonstrating slider; Rolex's Day-Date windows showing the visitor's
  own day and date; the FORGE identity page drawing the mark on its construction grid.
- **Pictures** marked `data-zoom` open full screen in a viewer with arrows.

Only `transform`, `opacity` and `clip-path` move, apart from the short heat pass on headings; anything tied to the
scroll is run by the browser itself where it can (`animation-timeline`), so a slow computer only pays while things land.

## The seasons: Doomsday, Christmas, then the New Year

Three seasons take over the site in turn, each on the visitor's own clock, then it goes back to the FORGE golds by itself:

| Season | On | Look |
|---|---|---|
| **Doomsday** (Avengers: Doomsday, in cinemas 18 December) | until the end of 24 December 2026 | the green of the stained-glass mark |
| **Christmas** (FORGE × KRAMPUS) | 25 December to the end of 31 December 2026 | FORGE gold over crimson heat, the ruby-glass mark |
| **New Year** (FORGE × 2027, "Look down") | 1 January to the end of 14 January 2027 | FORGE's own golds and mark |

- **When:** each page's `<head>` script adds `season` plus `theme-doom`, `theme-xmas` or `theme-ny` to the page. To move
  a date, change `new Date(2026, 11, 25)` (Christmas starts), `new Date(2027, 0, 1)` (the New Year starts) or
  `new Date(2027, 0, 15)` (the New Year ends) in `tools/shared/head.html` and in `404.html`, then run
  `node tools/shared.js` (the Foundry's own head script has the Christmas dates too).
- **Preview:** add `?season=doom`, `?season=xmas`, `?season=ny` or `?season=off` to any address (`?season=on` = Doomsday).
- **New Year on the home page:** the hero becomes his artwork `2027 New Year` (`D:\2027 New Year.psd`, 2880 x 1800):
  Colombo in 2027, a glass skyline, flying taxis, air lanes and the FORGE mark drawn in the sky by a drone show; below
  it a rain-soaked street where a girl holds a newborn and a shrine lamp is the only warm light. Cut from the PSD with
  `_originals/newyear-2027/bake.js` into `assets/img/season/ny-*` (sky as a clean plate, the drone mark, the skyline,
  the street with the girl, the taxis; each takes the finished picture's colours where it shows, and its hidden parts
  are graded to match; `-2x` versions for screens with about 1000 or more device pixels across, phones included,
  because the opening starts close on the sky). The opening is the message: it starts close on the sky with "In 2026 we
  taught machines to think and taxis to fly.", the drones light the mark, the camera comes down to the street with "We
  still could not keep her safe.", the lamp comes up and FORGE × 2027. lands, with "In 2027, look down" at her feet
  and the two lines as the lede. Afterwards light rain falls, a light runs across the drone mark now and then, the
  taxis hover and the lamp flickers. Parallax: sky 62vh, mark 46vh, skyline 30vh, taxis 22vh, street 6vh. On phones the
  artwork ends just above the words and the opening lines play below it. The nav keeps the gold FORGE mark.
- **The dots** behind every page (and the storm dots under Selected Work) sit at a little over half their old strength
  since 1 December 2026, so cards and text read clearly in every look.
- **The colours** are four tracked values (`--t-pale`, `--t-gold`, `--t-ember`, `--t-deep`) in `site.css`, one set per
  theme; everything that glows follows them. The nav mark and the browser tab icon change to the season's glass mark.
- **Doomsday on the home page:** the hero becomes the artwork `FORGE X DOOMSDAY` (Doom before the stained-glass mark),
  built from the PSD's layers into `assets/img/season/doom-*.webp`: it opens in black, green lightning strikes twice
  behind the mark, the glass lights from behind with Doom standing dark against it, and the world comes up as the
  title FORGE × DOOMSDAY. lands. The storm then carries on below the hero, in the page's dots.
- **Scroll parallax (both seasons):** the season scenes are in depth layers, each in a full-size wrapper moved by
  scroll-driven CSS (`animation-timeline: scroll(root)`, run by the compositor). Doomsday: the clean plate
  (`doom-back-1440`, mark and Doom removed in the PSD, graded to the finished picture) lags 62vh, the glass mark
  (`doom-mark`) 38vh, Doom (`doom-front`) 6vh, so he rises out of the scene; the glass's added glow fades out as soon as
  the layers part (its Doom-shaped hole only lines up at rest). Christmas: the workshop lags 62vh, the hand with its
  globe 6vh. The words drift down and fade, and the scene sinks into black after 40% of the scroll. The front layers
  are feathered at their foot. Browsers without scroll timelines show the hero still. The depth layers were made with
  `_originals/doomsday-tools/` (psd.js reads the PSD, depth.js cuts and grades the layers).
- **Christmas on the home page:** the hero becomes the artwork `FORGE x Krampus` (`D:FORGE x Krampus.psd`, 1440 x 900):
  Krampus's clawed, shackled and belled hand holds a snow globe on a blacksmith's bench, with the ruby-glass FORGE mark
  inside. Built from the PSD into `assets/img/season/krampus-*`: the workshop with its embers, glow and snow but no hand
  (`krampus-base`, rebuilt from the PSD's layers), the hand and globe cut from the finished picture (`krampus-hand`;
  both also at twice the size, `-2x`, from the 2880 x 1800 PSD, chosen by the head script for screens at least 600 wide
  with 1500 or more device pixels across, so tablets, retina laptops and big monitors are sharp and phones stay light),
  the ruby glow (`krampus-core`) and a mask of the inside of the glass that leaves out the claws in front of it
  (`krampus-globe-mask`). "The shake": it opens in the dark with only the ruby glow; moonlight comes up on the hand; a
  claw drags a bright scratch across the glass; the hand gives the globe a small shake (turning about the foot of its
  base), the snow inside swirls and the bell catches the light; FORGE × KRAMPUS. lands. Afterwards the snow inside
  keeps turning, the glow breathes, flakes of three kinds and sizes (specks, crystals, big soft ones) drift past, and
  now and then a glint runs along the scratch, and the golden glass ribbon through the middle of the mark glows in a
  slow loop: a warm light breathes in it, and a small hot light runs down it from top right to bottom left. Both stay
  inside the gold glass only (`krampus-gold-mask.png`, the ribbon traced from the PSD). Below the hero the storm in the
  dots becomes snow.
- **Fitting the Krampus scene:** the script in `index.html` keeps the hand, the globe and the bell (a window of the
  artwork, `WIN` in the script) fully on screen at every size. Phones and upright tablets (any screen taller than 4:5,
  and screens up to 820 wide that are not landscape) show the artwork at the top with the words low on the screen. On
  phones the whole window fits the width; on tablets the art grows until the globe's foot nears the words, so it
  reaches both screen edges with no empty band. Wide screens keep the full-bleed scene when it
  fits beside the words; otherwise it measures where the words end and slides (or, on narrow ones, shrinks) the scene
  so the window sits in the space to their right, with soft faded edges.
- **Snow on every page (Christmas only):** `assets/js/snow.js` (loaded on every page, the 404 and the Foundry) drops soft
  snow from just under the nav: tiny specks, soft uneven flakes, small clumps and a few turning crystals of two designs,
  each with its own size, speed and sway (38 flakes, 22 on phones). It never catches clicks, and it is off for computers
  that ask for less motion. The Foundry's own head script turns on the Christmas look in the same dates.
- **Going live:** the Christmas version waits on `preview` under the tag `xmas-2026`. The GitHub Action
  `.github/workflows/christmas.yml` (on `main`) merges that tag into `main` on 24 December at 12:00 UTC (Doomsday keeps
  running until each visitor's own midnight), switches the share picture to the Krampus scene at midnight in Sri Lanka
  going into 25 December, to the New Year scene (`og-newyear.jpg`) at midnight going into 1 January, and back to the
  FORGE picture at midnight going into 15 January. Each step has a back-up time
  later the same day (GitHub can delay or drop scheduled runs) and is safe to run twice; run it by hand with step
  `skip` to check that GitHub still accepts the job. If anything changes on
  `preview` before then, move the tag to the new commit (`git tag -f xmas-2026 && git push -f origin xmas-2026`).
- In both seasons the hero's heat mark and dot lattice do not run (their shader code is not even downloaded), the
  season's main pictures are preloaded from the head script, and everything rests while the hero is off screen.
- **Share picture:** share pictures cannot change by date on their own. The home page's share tags point at
  `assets/img/season/og-doomsday.jpg`; on 25 December switch them to `assets/img/season/og-xmas.jpg` (the Krampus scene), and after
  1 January back to `assets/img/og/home.jpg` (two lines in `index.html`: `og:image` and `twitter:image`).

## The Foundry (`/foundry/`)

The portfolio shows the best work; the Foundry keeps everything, in two views (Instrument Serif and Instrument Sans):

- **The wall** (`#/`): every piece on one endless wall that drifts slowly and can be dragged in any direction
  (or moved with the scroll wheel, a trackpad or the arrow keys). Film posters, concept posters and each campaign's
  key art are hung in the middle, where visitors look first. Hovering lifts a piece and dims the rest; the filter
  dock narrows the wall to Film (`#/film`), Events (`#/events`), Concepts (`#/concepts`), Social (`#/social`)
  or Print (`#/print`).
- **The premiere** (`#/<part>/<collection>`): choosing a piece flies it from the wall to the centre of the screen.
  The whole screen takes on the colours of the work, the collection's name stands behind it in giant outlined
  letters, and a filmstrip, the arrows, a swipe or the scroll wheel step through the collection and on into the
  next one. Tap the work to look closer. Closing flies it back to its place on the wall.
- **The index** (top right): every film, campaign and collection by name, with a preview on hover, plus the note
  on tribute work.

A short title opens the first visit of each session. With reduced motion there is no drift, flight or tilt;
everything simply fades.

- **Hidden on purpose:** it is not in the navigation. The doors are inside the archive on the home page: every
  poster in the two drifting rows, and the "Enter the Foundry" button under them.
- **Shareable:** every collection and piece has its own link, e.g. `/foundry/#/film/leo` or
  `/foundry/#/film/leo?p=leo-7-days-to-go`. Older links (`#/cinema/...`, `#/movies/...`, `#/campaigns/...`,
  `#/studio`, `#/harbour`, `#/vault`) still land in the right place.

### What belongs in the Foundry

Finished designs only: no process images, sketches, Figma screenshots, logo grids or logos. Every piece is
hung once, with a file name and a title of its own (`node tools/check.js` fails if a file is listed twice).
Films run Leo first, then newest to oldest; inside a film, posters follow the release campaign
(announcement, first look, main posters, countdown, release, box office).

A film or the concept list can carry `more: true` / `conceptsMore: true` to show "More posters on the way"
while a series is still being added; none do today.

### Adding work (one command, one paste)

One-time setup: install [Node.js](https://nodejs.org), then run `npm install` inside the `tools` folder.

1. Export the artwork to a folder (JPG, PNG, WebP or TIFF, any size). Folders inside `foundry/` are ignored by git.
2. From the repo root, run the tool with the image folder, the film or campaign id, and a name prefix:

   ```bash
   node tools/foundry-images.js "D:/Exports/Leo/Characters" movies/leo leo-character
   ```

   It writes `leo-character-01.webp`, `-02`... in two sizes (1600px for the premiere, 400px for the wall),
   continues the numbering if you add more later, and prints lines to paste (size and colour tone included).
3. Paste those lines into `foundry/data.js` under the right film and group, and write the `alt` text.

Naming: the tool numbers files (`<film>-main-NN`, `<campaign>-social-NN`); descriptive names such as
`leo-7-days-to-go` are better and can be set by renaming the files. Give every piece its own `title`
("7 days to go"); the group name becomes its label ("Countdown"), and the wall, filters, index and counts
update by themselves. Images are saved at quality 76 and stepped down until each viewer image is under 280 KB.

## Analytics

Visitor stats are on, with [GoatCounter](https://www.goatcounter.com): free, no cookies, no consent banner.
Dashboard: **https://forgestudio.goatcounter.com**

- Page views on every page, plus events: email copies, hidden-details hunt completions, and every collection opened
  in the Foundry (e.g. `/foundry/film/leo`).
- The site code `forgestudio` is set in `assets/js/site.js` and `foundry/foundry.js`. Remove the counter block in both to switch stats off.
- It stays off on `localhost`, so local testing never counts. Ad blockers may hide some visits.

## Email

Every email button writes to the studio address with the personal address copied in (cc), and "Copy email" copies
the studio address. Neither address is written in any page: both sit, encoded, in `assets/js/site.js` (`MAIL`,
`CC`, `TEL`), and links marked `data-mail`, `data-mail-text`, `data-tel` or `data-copy-email` are filled in on load.
`llms.txt`, `work.json` and `tools/build-catalogue.js` spell the address out in words.

## Being found

- Every case study carries structured details (what it is, who made it, where it sits in the site) in a small
  `application/ld+json` block in its `<head>`; the home page describes the person, the studio and the site.
- `work.json` is the whole catalogue as data: every case study, home poster and Foundry piece with titles, years,
  descriptions and image addresses. `tools/build-catalogue.js` builds it from the site itself.
- `llms.txt` is a plain summary for AI assistants. If your role, study or headline facts change, update it and the
  block in `index.html` together.
- "Seven years on" on the home page counts itself from today's date (`data-since="2019"`).

## Run locally

Any static server works, for example the VS Code **Live Server** extension, or:

```bash
npx serve .
```

## Deploy (GitHub Pages)

1. Push this folder to the root of a GitHub repository.
2. Repository **Settings → Pages → Build and deployment**: Source *Deploy from a branch*, branch `main`, folder `/ (root)`.
3. Keep the `CNAME` file so the site stays on `forgestudio.web.lk`. Tick **Enforce HTTPS** once the certificate is issued.

## Working on the site

This folder is the only working copy. Three habits keep the live site safe:

1. **Work on the `preview` branch.** GitHub Pages publishes `main`, and only `main`. Changes on `preview` can be
   committed and pushed freely without touching the live site.
2. **Check before publishing:** `node tools/check.js`. It changes nothing. It stops on broken links and images,
   missing `#sections`, mixed version stamps, Foundry pieces without their images, and shared parts that are out
   of step.
3. **Publish by merging `preview` into `main`** and pushing `main`, once the check passes and the change has been
   looked at locally (see "Run locally").

### Shared parts (head, nav, menu, contact footer and script tags)

The parts that repeat on every page live once, in `tools/shared/`:

| File | What it is |
|---|---|
| `head.html` | the motion and season check, icon, font preload and the stylesheet (with the version stamp) |
| `nav.html`, `menu.html` | the top bar and the phone menu |
| `contact.html` | "Let's forge something." with the email buttons, social links and the last line |
| `scripts.html` | the shared script, the portrait burn (home only) and the motion switch (with the version stamp) |

All eight pages use all five. (The other files in `tools/shared/` belong to the old pages and are no longer used.)

In a page they sit between two comments, and everything between them is written by a script:

```html
<!-- shared:nav work -->
  ...do not edit here: edit tools/shared/nav.html...
<!-- /shared:nav -->
```

To change a shared part, edit its file in `tools/shared/` and run `node tools/shared.js`. Every page is updated.

The word after the name (`home`, `work` or `resume`) is the kind of page. Inside a shared file,
`{{#home}}…{{/home}}` is kept only on the home page and `{{^home}}…{{/home}}` everywhere else; the same works for
`work` (case studies) and `resume`. That is how the home page keeps its in-page links (`#work`) while the other
pages link back to it (`index.html#work`).

`404.html` and the Foundry stand alone and have no shared parts (the 404 page uses addresses starting with `/`,
so it works wherever a missing page is asked for).

## Updating content

- **After changing CSS or JavaScript:** every page links its stylesheet and scripts with a version stamp
  (`site.css?v=20261202c`). Give them all a new one with `node tools/stamp.js 20261012a` (the date and a letter),
  so visitors' browsers fetch the new files instead of an old cached copy.
- **New work in the Foundry:** see "Adding work" above.
- **The home archive:** the two drifting rows of posters are plain HTML in `index.html` (section "The archive");
  each poster appears four times in its row so the loop never shows a gap. Images are the 400px versions in
  `assets/img/thumb400/`.
- **After any change to the work shown** (a new Foundry piece, a new case study): run
  `node tools/build-catalogue.js` so `work.json` stays true. (It also still reads the ten-poster list at the top of
  the old `assets/js/forge.js` for the catalogue's home posters.)
- **Text:** edit the HTML directly. Every page uses the same shared stylesheet and script.
- **Resume PDF:** replace `files/Thinura-Anjana-Resume-2026.pdf` (keep the same file name).

© 2026 FORGE Studio · Thinura Anjana

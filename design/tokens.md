# Calm Dark: design tokens → SwarmUI hooks

This file goes with `design/mockup.html`. Every visual decision in the mockup is listed here with the SwarmUI variable or selector that a theme would override.

- **Theme registration:** register an extension theme with `Program.Web.RegisterTheme(new("calm_dark", "Calm Dark", ["css/themes/modern.css", "css/themes/modern_dark.css", "ExtensionFile/MobilePass/Assets/calm-dark.css"], true))`. See `src/Core/WebServer.cs:96-108`, the built-in example at `:114`, and `docs/Making Extensions.md:42-49`.
- **Load order:** the extension's structural CSS loads before theme sheets (`src/Pages/Shared/_Layout.cshtml:7-30`). The theme sheet loads last and wins ties.
- **File references:** paths are relative to `src/wwwroot/` unless they start with `src/`. All line numbers are against SwarmUI v0.9.8.4 (`a62f90db`), the same pin as the hooks inventory in `.scratch/agents/mobile-pass/summary.md`.

**Legend:** **CSS** means theme CSS only. **CSS+JS** needs a small piece of extension JS. **Fix** marks a gap in Modern Dark that this theme fills.

## Colour

| Token | Value | Overrides | Cite | Needs |
|---|---|---|---|---|
| Canvas / image stage | `#0b0b0d` | `--background` | `css/themes/modern_dark.css:10` | CSS |
| Panel surface | `#131316` | `--background-panel` (nav, sidebar, batch, bottom bar, browser panes) | `modern_dark.css:16`; consumers `css/themes/modern.css:54-57` | CSS |
| Inset group surface | `rgba(255,255,255,.025)` | `--background-panel-subtle` (open input groups) | `modern_dark.css:17`; `modern.css:204-209` | CSS |
| Raised surface (dock, cards, list rows) | `#1b1b1f` | `--background-soft`, `--background-gray` | `modern_dark.css:2-3`; user rows `css/genpage.css:2273-2284` | CSS |
| Pressed / active pill | `#24242a` | new `--cd-surface-3` | n/a | CSS |
| Hairline | `rgba(255,255,255,.06)` | `--light-border`, `--shadow` | `modern_dark.css:5-6` | CSS |
| Strong line / field border | `rgba(255,255,255,.10)` | `--border-color`; `--button-border` at `.08` | `modern_dark.css:19`; `modern.css:16` | CSS |
| Ink: strong | `#f4f2ef` | `--text-strong` | `modern_dark.css:12` | CSS |
| Ink: body | `#d9d6d1` | `--text` | `modern_dark.css:11` | CSS |
| Ink: active tab | `var(--text-strong)` | `--text-color`, which Modern Dark never defines | used at `modern.css:115-118` | CSS · **Fix** |
| Ink: soft | `#8e8a85` (5.4:1 on panel) | `--text-soft` | `modern_dark.css:9` | CSS |
| Ink: faint (placeholder, disabled) | `#5f5c58` | new `--cd-text-faint`; also `--button-foreground-disabled` | `modern_dark.css:8` | CSS |
| Accent | `#e8956b` | `--emphasis`. This cascades into `--qbutton`, `--box-selected-*`, the progress bar, splitter hover, and checkbox `accent-color` | `modern_dark.css:13`; `modern.css:31-35,159-161`; `genpage.css:1929`; `site.css:342-344` | CSS |
| Accent (Generate fill) | `#e8956b` | `--emphasis-soft`, set equal to the accent so Generate is solid | `modern_dark.css:14`; consumer `modern.css:382-392` | CSS |
| Text on accent | `#1c110b` (8.5:1) | `--emphasis-text` (also `.btn-primary`, user-row hover) | `modern_dark.css:18`; `site.css:579-582`; `genpage.css:2285-2288` | CSS |
| Accent hover / press | `#f0a782` / `#d6845b` | new `--cd-accent-hover` / `--cd-accent-press`, applied to `#alt_generate_button:hover` | replaces `modern.css:394-398` | CSS |
| Accent tint (selection, active nav) | `rgba(232,149,107,.13)` | new `--cd-accent-tint` | n/a | CSS |
| Button fill / text | `#202024` / `#e9e6e2` | `--button-background`, `--button-text` | `modern_dark.css:15,20` | CSS |
| Button hover | `#2a2a30` | `--button-background-hover`. Upstream sets this with `!important`, so the theme must also use `!important` | `modern.css:29` | CSS |
| Button depth | inset 1px highlight + 1px drop | `--button-shadow`, which Modern Dark never defines | used at `modern.css:43-48,246` | CSS · **Fix** |
| Danger (Interrupt, Delete) | red at 12% / 22% fill, `#f19a90` text | `--danger-button-background(-hover)`, `--danger-button-foreground(-hover)`, `--danger-button-border` | `modern.css:19-23`; consumers `genpage.css:61-78` | CSS |
| Interrupt idle | transparent, faint | `.interrupt-button-none`; core toggles it in `js/genpage/main.js:80` | `genpage.css:71-74` | CSS |
| Step-progress bar | `#e9e6e2` (ink, not neon) | `--green` | `modern.css:18`; consumer `genpage.css:1931-1939` | CSS |
| Star | `#f2c46d` | `--star` | `site.css:22` | CSS |
| Slider | track `#26262c`, fill accent, thumb `#f4f2ef` | `--range-track-color`, `--range-value-color`, `--range-thumb-color`, `--range-thumb-width/height` | `modern_dark.css:21-22`; `site.css:1-14,1145-1197` | CSS |
| Texture | none | `--noise-image: none` | `modern.css:36` | CSS |
| Scrollbar | `rgba(255,255,255,.12)` | `--scrollbar` | `modern.css:40` | CSS |

## Shape, space, depth, motion

| Token | Value | Applies to (selector) | Cite | Needs |
|---|---|---|---|---|
| Panel gap | `6px` | `--panel-gap`; the splitters use the canvas colour, with an accent line on hover | `modern.css:39,155-171` | CSS |
| Panel radius | `12px` | `#currentimagecontent, #inputsidebartab_content, #rightsidebarcontent, #t2i_bottom_bar` | `modern.css:54-57` | CSS |
| Card / dock radius | `16px` desktop, `20px` phone | `.alt_prompt_region` (as the dock card); `.input-group-open .input-group-content` | `modern.css:204-209,342-358` | CSS |
| Image radius + shadow | `10px`; `0 24px 60px -20px #000c` | `#current_image img`, `.current_image_small #current_image_img` | `modern.css:291-305` | CSS |
| Tile radius / states | `10px`; hover ring, current = 2px accent ring offset 2px | `.image-block`, `.image-block:hover`, `.image-block.image-block-current`. This replaces core's full-accent hover flood | `genpage.css:272-371`; `modern.css:496-505` | CSS |
| Field | `8px` radius, canvas fill, focus = accent border + 3px 16% ring | `input[type=text]:focus, textarea:focus`; `#main_inputs_filter`; `.browser-header-bar input/select` | `site.css:345-348`; `modern.css:181-191,465-475` | CSS |
| Focus ring | `0 0 0 2px bg, 0 0 0 4px accent@55%` | `:focus-visible` on `.basic-button`, `.nav-link`, `#alt_generate_button` | `site.css:558-593`; `modern.css:382-398` | CSS |
| Tap target (phone) | ≥ 44px; Generate 52px | `.small-window .alt-prompt-buttons`, `.small-window .seed-button`, `.admin-user-manage-name` | `genpage.css:1639-1654`; `modern.css:405-410`; `genpage.css:2273-2284` | CSS |
| Motion | 120ms hover, 200ms state, `cubic-bezier(.2,.7,.2,1)`; respects reduced motion | all of the above. Core panel slides stay at their own 0.28s | `genpage.css:2807,2942,3006-3014` | CSS |

## Type

| Token | Value | Hook | Cite | Needs |
|---|---|---|---|---|
| Family | Inter, which SwarmUI already ships | `@font-face 'Inter'`. Extend the `font-family` rule from the Quick Tools/nav/button list to `body` via `--bs-body-font-family` | `modern.css:1-4,69-79`; `site.css:58-63` | CSS |
| Numerals | `font-feature-settings: "tnum"` | `.auto-input-*`, `.param_view_block`, token counts | `modern.css:283-289,317-326` | CSS |
| Mono | `ui-monospace, SF Mono, …` | `--font-monospace` (upstream is Courier New) | `site.css:15` | CSS |
| Scale | 28/600 · 20/600 · 15/600 · 14/400 · 13/500 · 12/400 · mono 12 | `.nav-tabs` (20px today → 13.5px), `.header-label` (15px), `.manage-users-left-title` (1.5rem → 13px caps label), `.admin-user-right-titlebar` | `modern.css:90-94,219-221`; `genpage.css:2289-2299` | CSS |
| Phone bump | body 15, UI 14, inputs 16 (no iOS focus zoom) | `.small-window` scope | `genpage.css:9-13` | CSS |
| Icons | Material Symbols Outlined (already loaded) | `::before` ligatures on nav links / edge hints | `modern.css:6-11,412-435` | CSS |

## Screen-level pieces

| Piece in mockup | Hook | Cite | Needs |
|---|---|---|---|
| Desktop top tabs as quiet text, active = faint fill | `.nav-tabs .nav-link`, `.active`, `:hover` | `modern.css:90-127` | CSS |
| Desktop queue chip in the top bar | `#num_jobs_span`. It lives in `#bottom_info_bar`, so restyling it in place is CSS-only. Moving it to the top bar needs `position:fixed` or a small JS move | `src/Pages/_Generate/GenerateTab.cshtml:163`; text from `js/genpage/main.js:60-66,86` | CSS (in place) / CSS+JS (moved) |
| Parameter group switch | `.auto-symbol`, `.input-group-header-activated .auto-symbol` restyled as a 30×18 switch | `modern.css:239-269` | CSS |
| Image stage without panel fill; meta + actions on one line | `#currentimagecontent` bg → canvas; `.current-image-data`, `.current-image-buttons` | `modern.css:54-57,317-340` | CSS |
| Prompt dock card + solid Generate | `#alt_prompt_region`, `.alt_prompt_textbox` (drop the inset bevel), `#alt_generate_button`, `#alt_center_button` | `modern.css:342-398` | CSS |
| Batch tiles: blurred live preview + shimmer, two progress bars | `.image-block-placeholder img`, `.image-preview-progress-overall/-current` (move from `top: 10rem` to the tile bottom) | `genpage.css:280-285,1908-1939` | CSS |
| Library bar: underline tabs, model chip | `#bottombartabcollection`, `#bottom_info_bar`, `.browser-*` | `modern.css:452-479`; `genpage.css:2912-2934` | CSS |
| Server → Users rows, selected tint, detail card | `.admin-user-manage-name`, `.manage-users-left/right`, `.manage-users-left-header` | `genpage.css:2251-2299`; `modern.css:533-535`. The stacking itself stays in `Assets/mobile-layout.css:31-49` | CSS |
| Server sub-tabs as pills | `#servertablist .nav-link` | `Assets/mobile-layout.css:6-17` (scroll); `modern.css:90-127` | CSS |
| Phone: Generate bottom-right under the thumb | reorder `.small-window .alt_prompt_main_line` grid areas to `"boxes boxes" "add buttons"`; `.alt-prompt-buttons` 52px | `genpage.css:1619-1654`. Core already reads `altRegion.offsetHeight` (`js/genpage/gentab/layout.js:746-748`) | CSS |
| Phone: "Parameters" / batch chips (top corners) | restyle the core edge hints `.mobile-edge-hint-left/-right` (created at `layout.js:589-590`) and move them to the top corners | `genpage.css:2953-2990` | CSS for icon-only. **CSS+JS** for the translated "Parameters" label and the batch count |
| Phone: Interrupt lights up only while running | `.interrupt-button-none` (core toggles it) | `genpage.css:71-74`; `main.js:80` | CSS |

## Pieces that need extension JS

The risk ratings are relative to core's swipe-panel logic in `src/wwwroot/js/genpage/gentab/layout.js`. That code owns `touchstart`, `touchmove`, and `touchend` on `document` (`:959-1142`). It decides which panel a gesture opens in `getMobileGestureForTouch` (`:479-511`): the outer sixths of the width, the bottom sixth of the height, or within 24px of an edge inside scrollable content. It sizes the stage in `reapplyMobilePositions` (`:725-767`) from `getViewportHeight()` (`:192-194`) and the bottom peek (`:449-457`).

| # | Idea | What the JS does | Risk | Why |
|---|---|---|---|---|
| J1 | **Top tabs → bottom nav** | CSS: `body.small-window > #toptablist { order: 2 }` (body is already a flex column, `genpage.css:9-20`). Neutralise the collapse with `transform:none !important; margin-bottom:0 !important` (`genpage.css:18-19`). Lift the fixed bottom sheet with `#t2i_bottom_bar { bottom: var(--cd-nav-h) }` (`genpage.css:2854-2866`). Hide the nav when `.mobile-keyboard-open` is set. **JS:** shadow `genTabLayout.getViewportHeight = () => innerHeight - nav.offsetHeight` (instance at `layout.js:1396`), then call `reapplyPositions()` | **Medium** | This is the only idea that touches core geometry. It overrides a core method by name, so an upstream rename would silently break it. It also shifts the bottom-sixth gesture zone upward, which is the intended effect, so the sheet still opens from the peek. Topbar-collapse drags (`:1021-1029`, `:279-298`) still run but become no-ops. Swipes that start on the nav's bottom 24px could open the bottom sheet (`:507`), so the nav needs the `.mobile-layout-scrim`-style exclusion or `touch-action`. Needs on-device testing of the keyboard pin path (`:197-218`, `genpage.css:2838-2844`) |
| J2 | **Swipe the hero image through the batch** | Passive `touchstart`/`touchend` on `#current_image`. It acts only when `genTabLayout.isSmallWindow && areAllMobilePanelsShut()`, the start X is inside `(w/6, 5w/6)`, the gesture is horizontal-dominant, and \|dx\| > `minSwipeDelta`. Then it calls `shiftToNextImagePreview(dx < 0)` (`js/genpage/gentab/currentimagehandler.js:742`). An optional follow-finger `transform` sits on the extension's own wrapper, and the synthetic click is suppressed so full-view doesn't open | **Low-medium** | Core ignores horizontal swipes in the middle two-thirds when all panels are shut (`:1108-1121`), so there is no double action. It must never `preventDefault` on `touchstart` and must leave the outer sixths alone. Vertical drags on the image still collapse the top bar in core (`:1063-1064`). Medium only if follow-finger is added, because it then competes with core's `touchmove` `preventDefault` paths |
| J3 | **Generate-button progress fill + hero progress label** | A `MutationObserver` on `#current_image_batch` watches the `style` of `.image-preview-progress-overall/-current`, which `js/genpage/helpers/generatehandler.js:253-258` writes. It mirrors the values into `--cd-progress` and `data-cd-progress` on `#alt_generate_button` and `#current_image`, and toggles `body.cd-generating` | **Low** | Read-only, with no touch or geometry involvement. If the selectors change upstream, the effect falls back to the plain button |
| J4 | **Edge-hint chip labels + batch count** | Sets translated text ("Parameters") and the `#current_image_batch` child count on `.mobile-edge-hint-left/-right`. Clicks still go through core | **Low** | Only text, and the elements are core's own (`layout.js:589-590`). The icon-only fallback is CSS-only |

**Not needed:** status colour on Interrupt, the switch styling, tile states, Server → Users, and the dock reorder are all CSS-only (see above).

## Open questions for Mike

1. Should the bottom nav (J1) ship in the first cut, or start with the CSS-only compact top bar and add J1 behind a user setting?
2. Should the queue chip move to the top bar (needs JS), or stay restyled in place in the bottom info bar?
3. Should the theme be a separate "Calm Dark" entry in the user's Theme select, or replace Modern Dark for this install?

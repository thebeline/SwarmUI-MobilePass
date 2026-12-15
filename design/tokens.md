# Calm Dark: decision spec (revision 2)

This file is the build spec for the Calm Dark theme. Design iteration now happens in the live SwarmUI install, so **this file is the authority, not `design/mockup.html`**. The mockup is still the r1 board and has not been updated. Where the two disagree, this file wins.

- **Theme registration:** `Program.Web.RegisterTheme(new("mobilepass_calm_dark", "Calm Dark", ["css/themes/modern.css", "ExtensionFile/MobilePass/Assets/calm-dark.css"], true))`. The ID is extension-prefixed (r3). `modern_dark.css` is not in the path list: Calm Dark defines all of its variables, and listing it would stop a live switch back to Modern Dark from unloading Calm Dark (`settings_editor.js:167-171`). See `src/Core/WebServer.cs:96-108`, the built-in example at `:114`, and `docs/Making Extensions.md:42-49`. No migration from the old `calm_dark` ID is needed: that build was never registered on a running server (its asset returned 404), and `_Layout.cshtml:8-17` ignores unregistered cookie IDs anyway.
- **Load order:** the extension's structural CSS loads before the theme sheets (`src/Pages/Shared/_Layout.cshtml:7-30`). The theme sheet loads last and wins ties.
- **Paths and pin:** paths are relative to `src/wwwroot/` unless they start with `src/`. All line numbers are against SwarmUI v0.9.8.4 (`a62f90d`).
- **Legend:** **CSS** means theme CSS only. **JS** means a small extension script that only adds classes, attributes or listeners to core markup; it never replaces core markup. **Fix** marks a gap in Modern Dark that this theme fills.

---

## Revision 2: what changed and why

The numbers refer to items in the adversarial critique (`.scratch/agents/design-critique/critique.md`). All eight items and the preserve list were accepted.

| # | Critique item | Decision in r2 | Section |
|---|---|---|---|
| 1 | The bottom nav and the keyboard must share one geometry contract | The native `#toptablist` becomes a fixed bottom nav of **56px + `env(safe-area-inset-bottom)`**, and the Quick Tools spacer is dropped. On Generate, that height is reserved once, as bottom padding on `#bottombartabcollection`. Core already counts that strip in `getMobileBottomPeekPx()`, so the stage, sheet and gesture maths stay core's. On every other tab, it is reserved once, as bottom padding on the tab pane. There is no `getViewportHeight` override. When the IME is open, the nav and peek are hidden, the prompt is pinned with core's pin, the prompt is a scrollable **16px** field, and the **52px** action row stays visible. | Phone geometry contract |
| 2 | Progress says something the data does not | Generate is always a solid button and never a meter, and Stop is a separate control. Remove the Generate fill, the image-top bar, `Image 1 of 4 · 60%` and the mini bar. Show **one** status label in the utility row next to the selected preview: `Workflow 15%` for the selected result only (r3: loading and queue stay in core's queue text). The detailed bars stay in Batch. | Progress and status |
| 3 | Cut the fake carousel, keep batch swipe | Remove the two-card follow-finger carousel and the dots. Swipe now selects on release only, with the thresholds below. The counter shows the real navigable `n / total`, with **44px** previous/next buttons beside it. | Phone swipe |
| 4 | Faint functional ink and real targets | Functional secondary ink is **`#92908d`** and active values are **`#f4f2ef`**. Focus is a **2px** solid peach outline at **2px** offset, and touch targets are **44×44px** or larger. `#5f5c58` is now used only for disabled controls. Edge hints and `+` get button semantics through JS, because size alone does not make them controls. Idle Interrupt is inert, with an **8px** gap to Generate. | Colour; States; Targets |
| 5 | Redraw against the existing DOM | The desktop Generate and phone Server → Users screens are re-specified region by region, in source order, with file:line cites. These r1 drawings were dropped because they are not CSS on real markup: the shared History/top-tab toolbar, the curated four-key metadata strip, user avatars and the selected check, the merged password/time subtitle, the regrouped user buttons, and the queue chip moved to the top bar. | DOM region map |
| 6 | Make the image win without a flattering crop | The image uses `object-fit: contain` at its real aspect ratio, with no `7 / 9` or `3:2` box. It gets a **4px** radius, a **1px `#34343a`** matte and no shadow. The counter and status move off the pixels into a **28px** neutral utility row. *(r3: the 176px desktop History default was dropped; History keeps SwarmUI's native height.)* Validate against the hostile fixture list. | Image stage; Validation |
| 7 | Flatten the nesting | Panels use a **4px** radius and controls and the dock **6px**. Card-in-card groups become one **1px** divider. Spacing is **4 / 8 / 16**, and image utility, dock and stage share one **16px** gutter. On the phone, one **44px** library affordance opens the real sheet, and there is no fake grab handle. | Shape and space |
| 8 | Give peach and type a job | Solid peach appears only on Generate. A thin peach line is used only for focus and the current selection. Queue, slider fill, tab backgrounds and nav selection are neutral. The gradient logo, CTA glow, shimmer, pulsing dot and fake caret are gone. Type is **15/22** prompt (**16/22** on phone), **13/18** controls, **12/16** metadata and **11/14** short phone nav labels. | Colour; Type |
| Preserve | Neutral untinted stage and warm accent; right-biased split Generate with a 44px options segment; outline (not flood) on the selected thumbnail; distinct starred state; co-located prompts; metadata in reach; distinct destructive actions; real Results/Batch/History and native permission-aware tabs | All kept. Each is restated as a rule below. | Throughout |
| Artwork | Hostile fixtures, plus empty and error states | Not rendered as static frames, because the owner moved iteration to live. They are kept as the acceptance checklist for the live install. | Validation |

---

## Colour

Contrast ratios marked † come from the critique's measurements. Everything else is a target to check in the live install.

| Token | Value | Overrides | Cite | Needs |
|---|---|---|---|---|
| Canvas / image stage | `#0b0b0d` | `--background` | `css/themes/modern_dark.css:10` | CSS |
| Panel surface | `#131316` | `--background-panel` | `modern_dark.css:16`; consumers `css/themes/modern.css:54-57` | CSS |
| Group surface | **none** (transparent); groups are separated by a divider, not a card | `--background-panel-subtle: transparent` | `modern_dark.css:17`; `modern.css:204-209` | CSS |
| Raised (dock, list rows, menus) | `#1b1b1f` | `--background-soft`, `--background-gray` | `modern_dark.css:2-3`; `css/genpage.css:2273-2284` | CSS |
| Pressed | `#24242a` | new `--cd-surface-3` | — | CSS |
| Opaque utility surface (only when an overlay on pixels can't be avoided) | `#151519` | new `--cd-utility` | — | CSS |
| Hairline / group divider | `rgba(255,255,255,.06)` | `--light-border`, `--shadow` | `modern_dark.css:5-6` | CSS |
| Field border | `rgba(255,255,255,.10)` | `--border-color`; `--button-border` at `.08` | `modern_dark.css:19`; `modern.css:16` | CSS |
| Image matte | `#34343a`, 1px | new `--cd-matte` | — | CSS |
| Ink: values, titles, prompt text | **`#f4f2ef`** | `--text-strong` | `modern_dark.css:12` | CSS |
| Ink: body | `#d9d6d1` | `--text` | `modern_dark.css:11` | CSS |
| Ink: active tab | `var(--text-strong)` | `--text-color`, which Modern Dark never defines | used at `modern.css:115-118` | CSS · **Fix** |
| Ink: functional secondary (NEG label, token counts, filter hints, metadata keys, inactive tabs, nav labels) | **`#92908d`** (5.39:1 on the dock †) | `--text-soft` | `modern_dark.css:9` | CSS |
| Ink: disabled only | `#5f5c58` (2.58:1 on the dock †, so it is **never** used for live controls) | `--button-foreground-disabled`, new `--cd-text-disabled` | `modern_dark.css:8` | CSS |
| Accent (Generate fill, focus, current selection) | `#e8956b` | `--emphasis`, `--emphasis-soft` (set equal so Generate is solid) | `modern_dark.css:13-14`; consumer `modern.css:382-392` | CSS |
| Text on accent | `#1c110b` | `--emphasis-text` | `modern_dark.css:18`; `site.css:579-582` | CSS |
| Accent hover / press | `#f0a782` / `#d6845b` | new `--cd-accent-hover` / `--cd-accent-press` on `#alt_generate_button` and `#alt_center_button` | replaces `modern.css:394-398` | CSS |
| Accent tint | **removed** (r1 used it for nav, list selection and the queue) | — | — | — |
| Button fill / text / hover | `#202024` / `#e9e6e2` / `#2a2a30` | `--button-background`, `--button-text`, `--button-background-hover` (needs `!important`, as upstream) | `modern_dark.css:15,20`; `modern.css:29` | CSS |
| Button depth | none (flat); state is carried by fill | `--button-shadow: none`, which Modern Dark never defines | used at `modern.css:43-48,246` | CSS · **Fix** |
| Danger (live Interrupt, Delete) | red fill at 12% / 22% hover, `#f19a90` text, border at 28% | `--danger-button-*` | `modern.css:19-23`; `genpage.css:61-78` | CSS |
| Interrupt idle | transparent, `#5f5c58` glyph, `pointer-events: none`, plus the native `disabled` attribute set by JS while the theme is on | `.interrupt-button-none` | `genpage.css:71-74`; toggled at `js/genpage/main.js:80` | CSS + JS |
| Slider | track `#26262c`, **fill `#d9d6d1`** (neutral), thumb `#f4f2ef` | `--range-track-color`, `--range-value-color`, `--range-thumb-color` | `modern_dark.css:21-22`; `site.css:1-14` | CSS |
| Batch tile bars | overall `#f4f2ef`, current step `#92908d` (both neutral) | `.image-preview-progress-overall` background; `--green` | `genpage.css:1922-1939`; `modern.css:18` | CSS |
| Star | `#f2c46d` | `--star` | `site.css:22` | CSS |
| Texture, glow, gradient, shimmer | none | `--noise-image: none`; no `box-shadow` glow on Generate; no logo gradient | `modern.css:36` | CSS |
| Scrollbar | `rgba(255,255,255,.12)` | `--scrollbar` | `modern.css:40` | CSS |

**Peach budget.** Solid peach fill appears on exactly one control: the Generate split button (`#alt_generate_button` + `#alt_center_button`). Thin peach appears in two places only: the 2px focus outline and the 2px current-selection marker (the batch/history tile ring and the selected user/role row). Peach is not used anywhere else, including sliders, switches, tabs, nav, the queue text, progress bars, checkboxes and splitter hover. Checkbox `accent-color` uses `--text` (`site.css:342-344`).

## Type

The family is Inter, which SwarmUI already ships. Extend the `font-family` rule from `modern.css:69-79` to `body` through `--bs-body-font-family` (`site.css:58-63`). Mono is `ui-monospace, "SF Mono", Menlo, Consolas, monospace` through `--font-monospace` (`site.css:15`), and is used for seeds and file paths only.

| Role | Size / line | Weight | Hook | Cite |
|---|---|---|---|---|
| Prompt (desktop) | **15/22** | 400 | `.alt_prompt_textbox` | `modern.css:342-358` |
| Prompt (phone) | **16/22** (prevents iOS focus zoom) | 400 | `.small-window .alt_prompt_textbox`; also every `.small-window input, textarea, select` | `genpage.css:1619-1660` |
| Controls (buttons, tabs, labels, list rows) | **13/18** | 500 (labels 400) | `.basic-button`, `.nav-link`, `.auto-input-name`, `.admin-user-manage-name` | `site.css:558-593`; `modern.css:90-127` |
| Metadata | **12/16** | 400; key in `#92908d`, value in `#f4f2ef` | `.current-image-data .param_view_block`, `.param_view_name` | `modern.css:317-326`; markup `js/genpage/helpers/metadatahelpers.js:261-263` |
| Phone nav label | **11/13**, up to two lines | 500 | `body.cd-nav-visible > #toptablist .nav-link` | `src/Pages/Text2Image.cshtml:51-67` |
| Section label (Roles, Users) | 13/18 | 600, `#92908d`, no caps | `.manage-users-left-title` (replaces 1.5rem) | `genpage.css:2292-2295` |
| Detail title (User: name) | 20/26 | 600 | `.admin-user-right-titlebar` (replaces 1.5rem) | `genpage.css:2296-2305` |

- **Figures:** `font-variant-numeric: tabular-nums` only where values align in a column: parameter value boxes (`.auto-input-*` number fields), the `n / total` counter and token counts. It is not set globally.
- **Mono:** the seed value and paths in metadata. Seed is the `param_view_block` whose class contains the seed tag hash, so in practice style it by `:has(.param_view_name[title*="seed" i])`.

## Shape and space

| Token | Value | Applies to | Cite |
|---|---|---|---|
| Panel radius | **4px** (0 where a panel meets a screen edge on the phone) | `#inputsidebartab_content, #currentimagecontent, #rightsidebarcontent, #t2i_bottom_bar` | `modern.css:54-57` |
| Control / dock radius | **6px** | `.basic-button`, inputs, selects, `#alt_prompt_region`, menus | `modern.css:342-358`; `site.css:558-593` |
| Image radius | **4px**, plus a 1px `#34343a` matte (`outline: 1px solid var(--cd-matte); outline-offset: 0`) and **no shadow** | `#current_image_img`, `.image-block img` | `genpage.css:222-228`; `modern.css:291-305` |
| Tile radius | 4px | `.image-block` | `genpage.css:272-371`; `modern.css:496-505` |
| Group nesting | open parameter groups get **no** card. Use one 1px `--light-border` divider above each group header | `.input-group-open .input-group-content` (drop bg/border/radius) | `modern.css:204-209` |
| Spacing: within a field group | **4px** (label ↔ control) | `.auto-input` internals | — |
| Spacing: between fields | **8px** | `.auto-input + .auto-input` | — |
| Spacing: between groups | **16px** | `.input-group + .input-group` | — |
| Column gutter (desktop) | **16px**, shared by the image utility row, the metadata block, the dock and the stage edge | `#current_image` padding-inline, `#current-image-extras-wrapper`, `#alt_prompt_region` margin-inline | `genpage.css:206-217,242-248` |
| Panel gap | 6px (native splitters keep their hit area) | `--panel-gap` | `modern.css:39,155-171` |
| Elevation | none on surfaces. Menus/popovers only: `0 8px 24px -8px rgba(0,0,0,.6)` | `.sui-popover` | — |
| Motion | 120ms hover, 200ms state, `cubic-bezier(.2,.7,.2,1)`; `prefers-reduced-motion` turns them off. Core panel slides stay at 0.28s. No looping animation anywhere (no pulse, shimmer or caret) | — | `genpage.css:2942` |

## States

| Control | Default | Hover | Pressed | Focus-visible | Disabled | Selected / live |
|---|---|---|---|---|---|---|
| Generate (`#alt_generate_button`) | solid `#e8956b`, `#1c110b` text | `#f0a782` | `#d6845b` | 2px `#e8956b` outline, 2px offset (offset gap shows canvas) | none from the theme. Core's error status is a severity class shared by "no backend", partial backend failures and version mismatch (`BackendHandler.cs:131-181`; `main.js:126-164`), not an availability signal, so Generate keeps its normal look and core behaviour in every error state | **Unchanged while generating.** It stays solid and tappable so you can queue more |
| Options segment (`#alt_center_button`) | same as Generate, with a 1px `rgba(28,17,11,.18)` divider; **44px** wide | same | same | same | none (always actionable; same reason) | — |
| Interrupt (`#alt_interrupt_button`) | idle: `.interrupt-button-none`, transparent, `#5f5c58`; JS also sets the native `disabled` attribute while the theme is on, so mouse, keyboard and assistive tech all skip it, and clears it on exit | — | — | — | idle = disabled | live: danger fill, `#f19a90`, 44×44 (52 tall on phone), **8px** gap to Generate |
| Secondary button (`.basic-button`) | `#202024` / `#e9e6e2` | `#2a2a30` | `#24242a` | outline as above | `#18181b` / `#5f5c58` | — |
| Ghost / icon button | transparent, `#92908d` | `rgba(255,255,255,.05)`, `#f4f2ef` | `rgba(255,255,255,.08)` | outline | `#5f5c58` | — |
| Text field / textarea | `#0b0b0d` fill, 1px `rgba(255,255,255,.06)` | border `.10` | — | border stays, plus 2px peach outline with 2px offset | `#5f5c58` text | invalid: 1px `rgba(229,98,88,.6)` |
| Tab (`.nav-link`) | `#92908d` text, no fill | `#d9d6d1` | — | outline | — | active: `#f4f2ef` text plus a 2px `#f4f2ef` underline (**not** peach, not a filled pill) |
| Phone nav item | icon plus short 11/14 label, both `#92908d` | — | `rgba(255,255,255,.06)` fill | outline | — | active: icon and label `#f4f2ef`, 2px `#f4f2ef` bar on top edge |
| Image tile (`.image-block`) | 4px radius, 1px matte | matte goes to `rgba(255,255,255,.24)`, no lift | — | outline | — | current: 2px peach ring at 2px offset (`.image-block-current`). Starred: 8px `#f2c46d` dot top-right, which keeps it distinct from current |
| Placeholder tile (`.image-block-placeholder`) | blurred preview with no shimmer; overall/current bars on the tile bottom (Batch only; the downloader and LoRA extractor keep core's bars) | — | — | — | failed: core's own X (`.image-block-failed`, `generatehandler.js:338-347`), drawn in danger ink `#f19a90`. *(r3: the r2 greyscale + "Failed" label was not built; core's X already marks the tile)* | — |
| User/role row (`.admin-user-manage-name`) | 48px row, `#d9d6d1` on transparent, 1px divider between rows | `rgba(255,255,255,.04)` fill (replaces the full-peach flood at `genpage.css:2285-2288`) | `#24242a` | outline | — | selected: 2px peach left marker plus `#f4f2ef` text. **This needs JS** (core exposes no selected state). The extension toggles `.cd-selected` from `clickUser`/`clickRole`. Never fake it with `:focus` |
| Switch (`.auto-slider-toggle`, `.auto-symbol`) | track `#2b2b31`, knob `#92908d` | — | — | outline | `#5f5c58` | on: track `#d9d6d1`, knob `#0b0b0d` (neutral, **not** peach) |

**Focus.** Every focusable element gets `:focus-visible { outline: 2px solid #e8956b; outline-offset: 2px; box-shadow: none; }`. This replaces the r1 ring at `site.css:558-593` and `modern.css:382-398`.

## Targets

- **Touch (`.small-window`):** every named control is at least **44×44px**: buttons, tabs, nav items, list rows (48px), edge chips, the `+` attachment button, prev/next and the options segment. Phone Generate is **52px** tall, with a 44px options segment.
- **Desktop pointer:** the dock Generate, options and Interrupt are 44px tall. Secondary and ghost buttons are at least 32px, which is above the WCAG 2.5.8 floor of 24px. *(This is a judgement call. The critique's 44px rule is applied in full to touch, and to the primary dock on desktop.)*
- **Semantics (JS):** `.mobile-edge-hint-left/-right` (created at `js/genpage/gentab/layout.js:589-596`) and `#alt_text_add_button` (a `span` at `src/Pages/_Generate/GenerateTab.cshtml:103`) get `role="button"`, `tabindex="0"`, a translated `aria-label`, and Enter/Space → `click()`. Icon-only buttons keep their native translated names as `aria-label`.

## Progress and status

- **One label.** A single status string is shown next to the selected preview, in the utility row (below). It is one real `<span class="cd-status" role="status">` in that row (r3; the `data-cd-status` attribute and generated content were removed), re-attached if core rebuilds the extras wrapper (`js/genpage/gentab/currentimagehandler.js:1082-1084`). It shows:
  - `Workflow 15%`: the selected image is a tracked preview. The number comes from that block's `.image-preview-progress-overall` width, which core writes at `js/genpage/helpers/generatehandler.js:253-258`. The block is matched by `data-batch_id` against `#current_image_img.dataset.batch_id` (`currentimagehandler.js:1080`). This is workflow progress for that one result, **not** a fraction of the batch.
  - *(empty)*: anything else. Model loading and queue state are global, not about the selected result, so they stay in core's aggregate queue text (`main.js:59-93`) (r3).
- **No backend** is not a progress state, and not an availability signal either (error severity covers partial failures and version mismatches, `main.js:126-164`). Generate and Options keep their normal look and core behaviour in every state (r3).
- **Generate is never a meter.** There is no fill, no percentage on the button and no glow.
- **Queue text** stays in place in `#num_jobs_span` (`GenerateTab.cshtml:163`, text from `main.js:86-93`), at 12/16 in `#92908d`, with no chip and no pulse. It does **not** move to the top bar.
- **Detailed bars** stay on Batch tiles only (`genpage.css:1908-1939`). Move them from `top: calc(10rem - 7px)` to the tile bottom: overall `#f4f2ef`, current `#92908d`, 2px each.

## Image stage

- `#current_image_img` / `.current-image-img`: `object-fit: contain` at the native aspect ratio (`genpage.css:222-228`). Do not impose a box ratio. The core sizing in `alignImageDataFormat()` (`currentimagehandler.js:858-901`) still sets `max-width` / `max-height`, and the theme does not fight it. The image has a 4px radius, a 1px `#34343a` outline and no shadow. There is no tint or filter on a finished image.
- **Utility row:** 28px tall, neutral, and **below** the pixels, never over them. It holds the `n / total` counter (phone), the status label and, on desktop, the `.current-image-buttons` row. If an overlay is ever unavoidable, it uses an opaque `#151519` background.
- **Phone prev/next:** two 28px glyph boxes flank `n / total`, each with a **44×44** hit area made by a `::before` at `inset: -8px`. They call `shiftToNextImagePreview(false/true)` (`currentimagehandler.js:742`).

## Phone geometry contract (item 1)

**Bottom navigation (phone layout)** is an account preference: **Auto** (default) enables it under any theme in **Mobile layout mode** (`body.small-window`), which follows the viewport (< 768px) unless the user forces Mobile or Desktop (`layout.js:151,664-675`). **Never** leaves the stock navigation and library layout in place. `bottom-nav.js` owns `body.mp-bottom-nav` only while enabled in Mobile layout and derives **one** visible state: `body.mp-nav-visible` = enabled ∧ `small-window` ∧ no open library sheet ∧ no `mobile-keyboard-open` ∧ no focused text entry (text-like `input`, `textarea`, editable elements; **not** `select`). That class alone drives placement, reservation and the Save footer offset.

| Rule | CSS | Why it is safe |
|---|---|---|
| Nav height token | `:root { --mp-nav-h: calc(56px + env(safe-area-inset-bottom, 0px)); }` | Defined once |
| Nav placement | `body.mp-nav-visible > #toptablist { position: fixed; bottom: 0; height: var(--mp-nav-h); z-index: 33; transform: none; margin: 0; overflow-x: auto }` | Out of flow, so `rootTop` drops to the top of the tab content. Plain declarations win by specificity over core's collapse transform (`genpage.css:14-19`); no `!important` |
| Nav hidden | `body.mp-bottom-nav.small-window:not(.mp-nav-visible) > #toptablist { display: none; }` | Sheet open, IME open or text entry focused: the nav never rides on the keyboard or under the sheet |
| Drop Quick Tools spacer | `#toptablist > .nav-item:has(> .nav-link:not([href]))` | Only core's href-less placeholder (`Text2Image.cshtml:68-70`); extension tabs using `.ms-auto` keep their place |
| Keep native tabs | The same `<li data-requiredpermission>` items (`Text2Image.cshtml:52-67`); permission-hidden tabs carry inline `display:none` (`permissions.js:27-38`) | The nav is not rebuilt |
| Labels | Icon line (20px ligature, `content: "x" / ""` so it has no accessible name) + label clamped to two lines at 11/13, `overflow-wrap: anywhere`; the link text stays the full accessible name | "Comfy Workflow" wraps instead of clipping |
| Focus | `.nav-tabs .nav-link:focus-visible { outline-offset: -4px }` on the clipped bottom strip (Calm Dark also insets focus on other tab strips) | The ring sits inside the 56px box |
| **Reservation on Generate** | `body.mp-nav-visible #bottombartabcollection { padding-bottom: var(--mp-nav-h); }` | Core already counts this strip's bounding height in the peek (`layout.js:449-457`); no core method is overridden |
| **Reservation elsewhere** | `body.mp-nav-visible > .tab-content > .tab-pane:not(#Text2Image) { padding-bottom: var(--mp-nav-h); }` | Simple, Utilities, User, Server and extension tabs |
| Save footer | `body.mp-nav-visible .settings_submit_confirmer { bottom: var(--mp-nav-h); }` | Same state as the nav |
| Prompt under IME | `.small-window .alt_prompt_textbox { font: 400 16px/22px; max-height: calc(22px * 4 + 16px); overflow-y: auto; }` | The action row stays visible at 52px |
| Dock order | `.small-window .alt_prompt_main_line { grid-template-areas: "boxes boxes boxes" "add count buttons"; }` | Replaces `genpage.css:1619-1630`. Core reads `altRegion.offsetHeight` (`layout.js:746-748`) |
| Library affordance | Collapsed peek = one 44px row: Model select (16px, label dropped so the name has room) + "Presets (n)" / "LoRAs (n)" indicators + queue text, ellipsised, and a 44px "Library" button calling core's `openMobilePanel('bottom')`. Library tabs and the Presets/LoRAs wrappers (`#current_presets_wrapper`, `#current_loras_wrapper`; core writes inline display at `presets.js:419`, `loras.js:256`) are hidden while collapsed, in both nav states | Full tools stay inside the sheet |
| Selections in the sheet | Open sheet: the info bar wraps and the two wrappers become full-width rows above the library tabs. One row per selection (`presets.js:381-392`, `loras.js:116-240`): name (LoRA names clamp to two lines), confinement select sized to its label (`field-sizing: content`), 72px weight input, 44px remove. Controls are 44px tall, with 16px text inputs and selects | `GenerateTab.cshtml:158-164` |
| Edge chips | `.mobile-edge-hint-left/-right` become 44px chips in the top corners. JS keeps core's glyph nodes (`aria-hidden`), adds the "Params"/"Batch n" label and button semantics, and restores the original nodes and attributes on exit | `genpage.css:2953-2990`; `layout.js:589-596` |

**Gesture boundary:** while the nav is visible, a `touchstart` on it stops propagation, so core's document-level panel/top-bar handler (`layout.js:1041-1064`) never sees nav touches; horizontal scrolling and native clicks are untouched. In 412×915 emulation a vertical drag starting 10px above the bottom on a nav link no longer opens the sheet. **Not yet verified on hardware:** OS gesture-nav edges, iOS Safari's toolbar, real IME resize timing, and short viewports (≤ 640px).

### Theme tokens

Set these on `:root` in a theme stylesheet to override the structural defaults. Keep inactive and active text readable against the navigation surface; active text also supplies the inset selection marker.

| Token | Used for | Default |
|---|---|---|
| `--mp-nav-bg` | Bar surface | `--background-panel`, then `--background`, then `Canvas` |
| `--mp-nav-border` | Bar and Library dividers | `--light-border`, then `--emphasis`, then `CanvasText` |
| `--mp-nav-fg` | Inactive tab labels and icons | 70% `--text-soft` mixed with `--text` to retain contrast; falls back to `--text` or `CanvasText` |
| `--mp-nav-fg-active` | Active labels, icons and marker | `--text`, then `CanvasText` |
| `--mp-nav-pressed` | Pressed wash | `--text` (or `CanvasText`) mixed 14% with transparent |

Calm Dark sets these tokens to its original palette. The structural stylesheet loads SwarmUI's Material Symbols font from `/fonts/MaterialSymbolsOutlined.woff2` even on legacy themes that do not load `modern.css`.

## Phone swipe (item 3)

Release-to-select only, using passive `touchstart`/`touchmove`/`touchend` on `#current_image` (AbortController-owned, removed on theme exit):

- **Act** only when `genTabLayout.isSmallWindow && genTabLayout.areAllMobilePanelsShut()` (`layout.js:236-238`) and the body has none of the panel-open, `.mobile-keyboard-open` or `.modal-open` classes.
- **Start zone:** the touch must start **on the selected media** (`#current_image_img`; on a video, above its 56px control strip) and in the centre two-thirds (`w/6 < x < 5w/6`). The outer sixths belong to core (`layout.js:501-506,1116-1121`).
- **Tracking:** the touch identifier is recorded; a second contact, or any panel/IME/modal class change mid-gesture, cancels.
- **Commit:** `|dx| ≥ 48px` and `|dx| ≥ 1.5 × |dy|` on the tracked finger. Then call `shiftToNextImagePreview(dx < 0)`.
- **Click suppression:** only after a committed change, and only **one** click within 400ms, within 24px of the release point, on the media, so that full view (`currentimagehandler.js:1081`) doesn't open. Any other click clears it; teardown clears it. Never call `preventDefault` on `touchstart`.
- **Counter:** `n / total` uses the same list core navigates. For the batch, that is `.image-block-img-inner` not inside `.image-block-placeholder` (`currentimagehandler.js:788-789`). When `batch_id == 'history'`, it is the history siblings (`:750-755`). If the current image isn't in the list, the counter is hidden. There are no dots.

## DOM region map (item 5)

### Desktop Generate, at 1440×900, in source order

| # | Region (as it renders) | Real element | Cite | Treatment | Needs |
|---|---|---|---|---|---|
| D1 | Top tabs row | `ul#toptablist.nav-tabs` with `li[data-requiredpermission]` items; Quick Tools spacer `li.ms-auto` | `src/Pages/Text2Image.cshtml:51-71` | 13/18 text tabs, `#92908d`; active `#f4f2ef` with a 2px ink underline; no logo, no fill | CSS |
| D2 | Quick Tools | `#quicktools-button.t2i-area-quicktools` (sits over the spacer) and `#popover_quicktools` | `src/Pages/_Generate/GenerateTab.cshtml:143-153` | Ghost button 32px, `#92908d` | CSS |
| D3 | Left panel: parameters | `#input_sidebar` › `#inputsidebartab_content` › `#main_inputs_filter`, `#main_inputs_area`, `.advanced_input_checkbox`. The single-tab subnav is hidden by core | `GenerateTab.cshtml:5-28`; subnav hide `layout.js:713-715` | 4px panel. Groups are flat, with one 1px divider each. Spacing 4/8/16. Values `#f4f2ef`. Native width **28rem** is kept, and splitter `#t2i-top-split-bar` is resizable | CSS |
| D4 | Stage | `#main_image_area` › `#current_image_wrapbox` › `#currentimagecontent` › `#current_image` | `GenerateTab.cshtml:29-46` | Canvas background, no panel fill, 16px gutter | CSS |
| D5 | Image | `.current-image-img` / `#current_image_img` (+ `#welcome_message` when empty) | `GenerateTab.cshtml:37`; built at `currentimagehandler.js:1076-1081` | contain, 4px, 1px matte, no shadow | CSS |
| D6 | Actions row (under the image at this width, since `.current_image_small` applies when the side space is under 30rem) | `#current-image-extras-wrapper` › `.current-image-buttons`: Use As Init · Edit Image · Star · Reuse Parameters · More ⮟ (user-configurable) | `currentimagehandler.js:1082-1084,1389-1396`; defaults `:942`; layout `:858-901` | 28px utility row: ghost 32px buttons in 13/18, wrapping. Star keeps `.button-starred-image` in `#f2c46d`. The status label sits at the row's start | CSS (+ JS for the status attribute) |
| D7 | Metadata | `.current-image-data` › every `.param_view_block` (prompt, negative prompt, model, seed, steps, CFG, size, …) | `currentimagehandler.js:1394-1396`; `metadatahelpers.js:261-263` | **All** blocks, wrapping, 12/16: key `#92908d`, value `#f4f2ef`, seed in mono; `max-height` with scroll (`genpage.css:242-248`). There is no curated four-key strip; that would need metadata extraction | CSS |
| D8 | Batch panel | `#current_image_batch_wrapper` › `.batch-gear-button` (⚙ popover: Clear Batch, auto-swap toggles) › `#current_image_batch` | `GenerateTab.cshtml:46-95` | 4px panel. The gear is a 32px ghost icon button in the panel's top-left. There is **no** invented "Batch · 8 images · Clear" header. Tiles follow States. Native width **21rem** is kept | CSS |
| D9 | Prompt dock | `#alt_prompt_region` › `#alt_prompt_extra_area`, `.alt_prompt_main_line` (`+`, token counts, two textareas, buttons) | `GenerateTab.cshtml:96-121`; width set at `layout.js:784` | `#1b1b1f` dock, 6px radius, 1px `.10` border, no shadow. 16px gutter matches D4–D7. Prompt 15/22 `#f4f2ef`; negative 13/18 with a `#92908d` "Neg" label; token count 12/16 `#92908d`; Generate split at 44px; Interrupt with an 8px gap | CSS |
| D10 | Mid splitter | `#t2i-mid-split-bar` | `GenerateTab.cshtml:156` | Canvas colour; 1px `#34343a` line on hover (not peach) | CSS |
| D11 | Info bar | `#bottom_info_bar`: other info · **Model** select · presets · LoRAs · `#num_jobs_span` | `GenerateTab.cshtml:158-164` | 12/16 row. The Model select is a 6px field. The queue text stays here, in `#92908d` | CSS |
| D12 | Library tabs | `#bottombartabcollection` (History … Tools) | `GenerateTab.cshtml:165-193` | 13/18 underline tabs, ink underline | CSS |
| D13 | Library body | `#t2i_bottom_bar_content` › `#image_history.browser_container` › `.browser-folder-tree-container`, splitter, `.browser-fullcontent-container` › `.browser-header-bar` (refresh, up, depth, filter, format select) | `GenerateTab.cshtml:194-197`; built at `js/genpage/helpers/browsers.js:645-682` | History tools stay **inside** the browser header, and are not merged with the top tabs. Height is SwarmUI's own: native `49vh` (`layout.js:818-827`) and the user's splitter drag. **J6 (176px first-run height) was dropped in r3**: core persists any `bottomSectionBarPos` as the `barspot_pageBarMidPx` cookie (`layout.js:109-110,803-827`), so a theme default would become the user's stored drag and could not be undone reliably | CSS |

### Phone Server → Users, at 412×915, in source order

Stacking comes from `Assets/mobile-layout.css:19-54`. Rows are built at `src/wwwroot/js/genpage/server/servertab.js:137-145` (users) and `:490-498` (roles). The detail is built at `:166-198`.

| # | Region | Real element | Cite | Treatment | Needs |
|---|---|---|---|---|---|
| U1 | Server sub-tabs | `#servertablist .nav-link` (horizontal scroll already) | `Assets/mobile-layout.css:6-17` | 44px text tabs with an ink underline on the active tab. **Not pills** | CSS |
| U2 | Filter | `#admin_user_filter` + `#admin_user_clear_input_icon` | `src/Pages/_Generate/ServerTab.cshtml:345-348` | 44px field at 16/22, `#92908d` placeholder; the clear icon gets a 44px hit area | CSS |
| U3 | Roles header | `.manage-users-left-header` › `.manage-users-left-title` "Roles" + `.basic-button` "Add Role" | `ServerTab.cshtml:349-352` | Label 13/18 600 `#92908d`; button 44px | CSS |
| U4 | Role list | `#manage_users_leftbox_content_rolelist` › `.admin-user-manage-name` | `ServerTab.cshtml:353`; `servertab.js:490-498` | 48px rows with 1px dividers on `#131316`, 4px group radius. No chevrons, no avatars | CSS |
| U5 | Users header | `.manage-users-left-header` "Users" + "Add User" | `ServerTab.cshtml:354-357` | as U3; Add User is **44px** (was 36) | CSS |
| U6 | User list | `#manage_users_leftbox_content_userlist` › `.admin-user-manage-name` | `ServerTab.cshtml:358`; `servertab.js:137-145` | as U4. Selected row gets the 2px peach left marker (JS `.cd-selected`) | CSS + JS |
| U7 | Splitter | `#manage_users_splitbar` | `ServerTab.cshtml:360` | hidden (already) | CSS |
| U8 | Detail title | `.admin-user-right-titlebar` "User: **name**" | `servertab.js:176` | 20/26 600; drop the dashed name border (`genpage.css:2301-2305`) | CSS |
| U9 | Delete / Impersonate (or the "This is you!" notice) | two `.basic-button` in source order: **Delete User**, then **Impersonate User** | `servertab.js:177` | Each is 44px and they wrap. Delete uses the danger style through `[onclick*="deleteUser"]`. Order is unchanged | CSS |
| U10 | Change password + "Password was set by: **Admin**" | `.basic-button` + text + `.password-set-by-field` | `servertab.js:178-179` | Button 44px; the text wraps below it at 12/16 `#92908d`. Not merged with the time line | CSS |
| U11 | OAuth email | text + `input.oauth-email-field` + `.basic-button` "Apply OAuth Email Change" | `servertab.js:180` | Field 44px at 16/22, full width; button 44px on its own line. While the field is focused, the nav is hidden (contract) | CSS |
| U12 | Total generation time | text + `.total-gen-time-field` | `servertab.js:181` | 12/16, value `#f4f2ef` | CSS |
| U13 | User settings | `#admin_edit_user_settings_container` (`buildSettingsMenu` output) | `servertab.js:182,196` | Same field and switch styles as the parameters, at 16px group spacing | CSS |
| U14 | Save/Cancel for dirty settings | `.settings_submit_confirmer` (fixed, bottom, z 1000) › "Save N edited setting(s)?" + Save (primary) + Cancel | `servertab.js:183-187`; `site.css:660-678`; phone `genpage.css:2997-3010` | `#1b1b1f` bar above the nav. Save is a 44px neutral primary (`#f4f2ef` fill, `#0b0b0d` text, **not** peach); Cancel is a 44px secondary | CSS |

**Dropped from r1:** user avatars, the selected check icon, row chevrons, the merged "password · time" subtitle, the 2-column button grid with Delete moved last, and the in-card switch list. None of these exist in the markup.

## Extension JS (complete list)

| Script | What | Touches |
|---|---|---|
| `bottom-nav.js` | Reads the account preference, adds the User → Generate Tab Layout select, saves immediately and reverts the control on failure | Extension APIs `MobilePassGetBottomNav` (`read_user_settings`) and `MobilePassSetBottomNav` (`edit_user_settings`); core's generic user data store |
| `bottom-nav.js` | Derives the single visible state, stops nav touches at the strip, and adds Library, preset/LoRA count buttons and accessible row remove actions; restores core's DOM when disabled | Body class/focus and selection observers; existing tab links and `genTabLayout.openMobilePanel('bottom')`; no core methods are replaced |
| `bottom-nav.js` | Removes obsolete Calm Dark keys and stale toggles | `calm_dark_history_default_applied`, `calm_dark_bottom_nav` and `.cd-nav-toggle`; no `barspot_*` state is touched |
| `calm-dark.js` | Status label and pager for the selected result; release-to-select swipe | Observes stage and batch; calls `shiftToNextImagePreview` |
| `calm-dark.js` | Labels Params/Batch edge hints and gives click-only Generate controls button semantics | Attributes, translated labels and keyboard handlers |
| `calm-dark.js` | Mirrors idle Interrupt into native disabled state and relayouts when the in-flow status bar changes height | Interrupt class and status-bar size observers |
| `calm-dark.js` | Marks the current user/role row and adds keyboard activation | Observes the user/role lists and their detail pane |

Calm Dark's script activates only with its stylesheet and restores its changes when the theme is switched. The structural navigation remains active across theme switches.

## Validation: acceptance in the live install

These were not rendered as static frames, because the owner moved iteration to the live install. Check each fixture on desktop (1440×900) and phone (412×915):

- **Near-white product shot:** the 1px `#34343a` matte must keep the edge visible against `#0b0b0d`; nothing may overlay the pixels.
- **Dense, bright, busy scene:** chrome must not compete; there is no peach anywhere near the image.
- **Near-black image:** the matte must separate it from the canvas.
- **Portrait, square and wide outputs:** contain only, never cropped; the dock and utility row must stay on the 16px gutter.
- **Empty state (no results yet):** `#welcome_message` (`GenerateTab.cshtml:37`) is centred on the canvas at 13/18 `#92908d`. There is no counter, no status, and Generate stays enabled.
- **Error state (no backend, or any other error status):** Generate and Options keep their normal peach look and core's behaviour; the theme does not restyle them as disabled, because core exposes no generation-availability signal. The status label is empty. Core's own message is set with `innerText` in the top status bar (`main.js:163-164`; no link), shown in flow above the tabs in danger ink `#f19a90` on `#1b1b1f`.
- **Contrast spot-check:** `#92908d` on `#1b1b1f` is ≥ 4.5:1 †. Re-measure `#92908d` on `#131316` and `#0b0b0d` in the live theme.
- **Device geometry:** the test matrix in *Phone geometry contract*.

## Open questions for Mike

1. ~~Should the bottom nav ship on by default in small-window mode, or behind a user setting?~~ Resolved: a per-user setting enables bottom navigation under any theme in Mobile layout mode by default.
2. Should Calm Dark be a separate Theme entry, or replace Modern Dark for this install?
3. ~~Is the J6 first-run History height (176px) wanted?~~ Resolved in r3: dropped; History keeps SwarmUI's native height.

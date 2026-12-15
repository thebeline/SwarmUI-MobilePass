# Bottom navigation as an extension feature (per-user setting, any theme)

Decided with Mike 2026-12-15.

## Goal

The phone bottom navigation is the extension's main feature, not a Calm Dark feature. It works under
every theme, takes its colours from the active theme, and each user controls it with one setting.

## Decisions

- **Setting:** `Bottom navigation` with two values, `auto` (default) and `never`.
  - `auto`: the nav is on whenever SwarmUI is in Mobile layout mode (`body.small-window`; viewport
    under 768px or forced under User → Generate Tab Layout). This matches today's Calm Dark behaviour.
  - `never`: the extension adds no nav and SwarmUI's stock mobile layout is untouched.
  - No `always` (desktop-width) mode: core's Library sheet and peek only exist in Mobile layout mode.
- **Storage:** per user, server-side, through core's generic data store
  (`User.SaveGenericData` / `GetGenericData`, `src/Accounts/User.cs:122-181`), behind extension API
  route(s) registered with `API.RegisterAPICall` (pattern: `src/BuiltinExtensions/GridGenerator/GridGeneratorExtension.cs:287-289`).
  SwarmUI has no hook for extensions to add fields to User Settings (`src/Core/Settings.cs:399`).
  Missing or unreadable value means `auto`. A failed fetch means `auto`.
- **Control:** a select on the User tab, labelled "Bottom navigation (phone layout)", options Auto/Never.
  It saves on change and applies live without a reload. It is not part of core's settings-editor Save flow.
- **Theme independence:**
  - JS: bottom nav, the Library button, and the Presets (n) / LoRAs (n) peek chips leave `CalmDarkTheme`
    and become their own controller in a new `Assets/bottom-nav.js`, gated by the setting and
    `small-window`, never by `--cd-theme`. They move together because the nav hides core's library tabs
    and the Library button is the replacement way to open the sheet.
  - CSS: nav geometry, reservation, peek collapse and the functional sheet rows move to a structural
    stylesheet that loads for every theme. Colours only through tokens:
    `--mp-nav-bg`, `--mp-nav-border`, `--mp-nav-fg`, `--mp-nav-fg-active`, `--mp-nav-pressed`.
    Defaults resolve from core variables with fallbacks, because legacy themes do not define every
    modern variable (`--background-panel` is missing from dark_dreams, gravity_blue, cyber_swarm,
    punked, eyesear_white; `--light-border`, `--text`, `--text-soft`, `--emphasis` exist in all 15).
    The pressed state derives from the text colour (no hardcoded white wash).
  - Calm Dark sets the tokens to its current values; its nav must look identical to before.
  - Icons: core declares the Material Symbols `@font-face` only in `css/themes/modern.css:7-12`;
    legacy themes do not load it. The structural stylesheet declares the face itself (pointing at
    core's `fonts/MaterialSymbolsOutlined.woff2`) so icons render under every theme.
  - Class/variable prefix for the extension feature: `mp-` (`mp-bottom-nav`, `mp-nav-visible`,
    `mp-library-button`, `mp-peek-chip`, `--mp-nav-h`). Calm Dark-only features keep `cd-`.

## Must keep (deliberate existing behaviour)

- The bottom-bar keyboard workaround in `Assets/mobile-layout.css` (restored in fc5cd48).
- One derived visible state: nav visible = enabled ∧ small-window ∧ no open library sheet ∧ no
  `mobile-keyboard-open` ∧ no focused text entry (select does not count). It drives placement,
  reservation and the Save-footer offset together.
- Reservation on Generate via `#bottombartabcollection` padding (core counts it in
  `getMobileBottomPeekPx()`), and on other tab panes via pane padding. No viewport-height override.
- Nav touches stop at the nav while it is visible (core's document gesture handler, layout.js:507,1041-1064).
- Quick Tools spacer hidden; extension tabs kept; permission-hidden tabs stay hidden.
- Full undo on disable: turning the setting to Never (or leaving small-window) restores core markup.
- The one-time localStorage cleanup of obsolete keys and removal of stale `.cd-nav-toggle` nodes.

## Done when

- Under each of: Modern Dark, Modern Light, Solarized, Catppuccin Latte, Catppuccin Mocha,
  Dark Dreams (legacy), Eyesear White (legacy), Calm Dark — at 412×915 touch with setting Auto — the
  nav shows with readable themed colours and icons, the collapsed peek is one row with Library, and the
  sheet's preset/LoRA rows work.
- Setting Never: stock SwarmUI mobile layout, no extension nav nodes or classes.
- Setting change applies live; persists across reload and is per user.
- 1440×900: no nav regardless of setting.
- Live theme switches keep the nav working; Calm Dark nav unchanged from before (screenshot compare).
- README and `design/tokens.md` describe the setting and the theme-token contract; the README line
  "There is no separate setting; pick another theme to go without the bottom bar" is gone.

# Mobile Pass for SwarmUI

Mobile Pass is a SwarmUI extension with two layers:

- **Structural layer** (`Assets/mobile-layout.css`, `Assets/bottom-nav.css`, `Assets/bottom-nav.js`): loads for every theme. It fixes layout, overflow and stacking on phones and provides optional bottom navigation in SwarmUI's Mobile layout mode. The navigation takes its colours from the active theme.
- **Calm Dark** (`Assets/calm-dark.css`, `Assets/calm-dark.js`): an opt-in theme with a neutral image stage, one warm accent on Generate, and additional phone controls. Its script does nothing under any other theme.

## Install

From the root of your SwarmUI checkout, clone this repository into `src/Extensions/MobilePass`, stop SwarmUI, then start it with the rebuild launcher. For example, on Linux:

```sh
git clone https://github.com/thebeline/SwarmUI-MobilePass src/Extensions/MobilePass
./launch-linux-dev.sh
```

On Windows use `launch-windows-dev.ps1`. To uninstall, move the `MobilePass` directory out of `src/Extensions` and restart SwarmUI.

## Update

Run `git pull` in `src/Extensions/MobilePass` and restart SwarmUI. SwarmUI names each extension build after the extension's git commit (`src/Core/ExtensionsManager.cs:207-227`), so a pull followed by a normal restart rebuilds it. If the files changed without a new commit (copied in by hand, or installed without `.git`), run `touch src/bin/must_rebuild` from the SwarmUI root before restarting.

**Browsers may keep the old files after an update.** SwarmUI versions extension asset URLs by SwarmUI's own version and commit, not the extension's, so the URLs don't change when only the extension updates. Clear the site's data in the browser (Brave: *Shred site data*) after updating.

## Enable Calm Dark

Open **User → User Settings**, set **Theme** to **Calm Dark** and save. The theme applies straight away and is remembered per user. Pick **Modern Dark** to go back; Calm Dark removes everything it added. It never changes SwarmUI's stored panel sizes, so History keeps its native height and any splitter position you set.

## Phone bottom navigation

Bottom navigation works with every SwarmUI theme. Under **User → Generate Tab Layout**, set **Bottom navigation (phone layout)** to **Auto** (the default) or **Never**. The setting is saved to your SwarmUI account and takes effect immediately; there is no separate Save step.

- **Auto** moves SwarmUI's top tabs into a 56px bar in **Mobile layout mode** (automatic below 768px wide or forced with **Mobile/Desktop Layout**). Each tab has an icon and up to two lines of text. Extension tabs are included, and tab permissions still apply.
- **Never** leaves the top tabs and Generate library in their standard SwarmUI positions.

When bottom navigation is enabled, the Generate tab's library collapses to one row with the model picker, queue and a **Library** button that opens the full sheet. The bottom navigation hides while the keyboard is open, a text field is focused or the library sheet is open.

### Presets and LoRAs on a phone

With bottom navigation enabled, the collapsed library row shows the Model picker and, while any are selected, **Presets (n)** and **LoRAs (n)** buttons. Tapping one opens the library sheet on that tab. At the top of the open sheet, each selected preset and LoRA has its own row. A LoRA row has its name, the confinement picker (**@ Global**, Base, Refiner, Video, VideoSwap), the weight field and a remove (**×**) button. A preset row has its name and a remove button. These are SwarmUI's own controls, enlarged to 44px targets with 16px text; changing them updates the hidden LoRA parameters exactly as on desktop. Tapping a LoRA's name still opens SwarmUI's info popover.

## What Calm Dark adds in Mobile layout mode

- A status label under the selected image: `Workflow 15%` while the selected result is generating. It reports only that result's tracked progress; model loading and the queue stay in SwarmUI's own queue display.
- Release-to-select swipe on the image: start a left or right swipe on the image itself to step through the batch or history. The outer sixths of the screen stay with SwarmUI's own panel gestures.
- `n / total` with previous and next buttons under the image.
- Labelled **Params** and **Batch** chips in place of the bare edge arrows, with button semantics for keyboards and screen readers.
- The idle Stop button is disabled (not just greyed) while nothing is running; it is re-enabled when you leave the theme.

## Structural changes and upstream candidates

- Keep the top navigation and Utilities, User, and Server subnavigation in horizontally scrollable single rows.
- Stack Server → Users' account picker and details in one vertical scroller. Let wide Extensions tables scroll locally and wrap long log messages.
- Keep Generate's welcome content compact without overriding core's image sizing or keyboard positioning.
- Dock Swarm's Comfy Workflow controls above the iframe on phones. No styles run inside the iframe.
- Keep User's API-key and layout tables within their own scroll containers, and stack the Simple tab's browser and workflow editor.

These are independent candidates for upstream mobile layout changes. The selectors in `Assets/mobile-layout.css` and `Assets/calm-dark.css` cite the targeted SwarmUI v0.9.8.4 source. The theme's design spec is `design/tokens.md`.

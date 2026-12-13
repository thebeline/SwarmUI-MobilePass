# Mobile Pass for SwarmUI

Mobile Pass is a SwarmUI extension with two layers:

- **Structural layer** (`Assets/mobile-layout.css`): loads for every theme and only acts at viewport widths of 768 CSS pixels and below. It fixes layout, overflow and stacking on phones, with no colours or fonts, and leaves desktop and Generate's swipe and keyboard behaviour to SwarmUI.
- **Calm Dark** (`Assets/calm-dark.css`, `Assets/calm-dark.js`): an opt-in theme with a neutral image stage, one warm accent on Generate, and phone UX on top of SwarmUI's own mobile layout. Nobody gets it unless they pick it, and the script does nothing under any other theme.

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

With Calm Dark active, **Mobile layout mode** (SwarmUI's own: automatic below 768px wide, or forced under **User → Generate Tab Layout**) can move SwarmUI's own top tabs (including extension tabs, and still hiding any tab you lack permission for) into a 56px bar at the bottom of the screen, with an icon and a label of up to two lines each. It is off by default and has only been tested in browser emulation, not yet on a real phone. To turn it on, open **User → Generate Tab Layout** on the device and tick **Phone bottom navigation (Calm Dark)**. The setting is saved in that browser only (`localStorage` key `calm_dark_bottom_nav`), so desktop and other devices are unaffected.

When the bar is on, the Generate tab's library collapses to one row (model, queue and a **Library** button that opens the full sheet), and the bar hides while the keyboard is open, a text field is focused or the library sheet is up.

### Presets and LoRAs on a phone

In Mobile layout mode, with the bottom bar on or off, the collapsed library row shows the Model picker and, while any are selected, **Presets (n)** and **LoRAs (n)** buttons. Tapping one opens the library sheet on that tab. At the top of the open sheet, each selected preset and LoRA has its own row. A LoRA row has its name, the confinement picker (**@ Global**, Base, Refiner, Video, VideoSwap), the weight field and a remove (**×**) button. A preset row has its name and a remove button. These are SwarmUI's own controls, enlarged to 44px targets with 16px text; changing them updates the hidden LoRA parameters exactly as on desktop. Tapping a LoRA's name still opens SwarmUI's info popover.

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

# Mobile Pass for SwarmUI

Mobile Pass is a structural stylesheet for SwarmUI, active at viewport widths of 768 CSS pixels and below. It adds no JavaScript and leaves desktop, theme styling, and Generate's swipe and keyboard behavior to SwarmUI.

## Install

From the root of your SwarmUI checkout, clone this repository into `src/Extensions/MobilePass`, stop SwarmUI, then start it with the rebuild launcher. For example, on Linux:

```sh
git clone /path/to/swarmui-mobile src/Extensions/MobilePass
./launch-linux-dev.sh
```

On Windows use `launch-windows-dev.ps1`. SwarmUI v0.9.8.4 also compiles new third-party extensions on a normal startup. To uninstall, move the `MobilePass` directory out of `src/Extensions` and restart SwarmUI.

## Changes and upstream candidates

- Keep the top navigation and Utilities, User, and Server subnavigation in horizontally scrollable single rows.
- Stack Server → Users' account picker and details in one vertical scroller. Let wide Extensions tables scroll locally and wrap long log messages.
- Keep Generate's welcome content compact without overriding core's image sizing or keyboard positioning.
- Dock Swarm's Comfy Workflow controls above the iframe on phones. No styles run inside the iframe.
- Keep User's API-key and layout tables within their own scroll containers, and stack the Simple tab's browser and workflow editor.

These are independent candidates for upstream mobile layout changes. The selectors in `Assets/mobile-layout.css` cite the targeted SwarmUI v0.9.8.4 source. A separate custom theme can layer its palette and visual styling on top.

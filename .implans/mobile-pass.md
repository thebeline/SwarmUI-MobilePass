# SwarmUI mobile pass: extension plan

## Goal

SwarmUI (latest master, v0.9.8.4) is usable from a phone: Galaxy S Ultra running Brave, portrait, a CSS viewport of about 412x915 at DPR 3.5. The fix ships as a SwarmUI extension, so core files stay untouched and upstream updates don't clobber it. Keep every fix small and self-contained, so each one could later go upstream as a PR to `src/wwwroot/css/genpage.css`.

## Mechanism (from SwarmUI docs/Making Extensions.md)

- An extension is a C# class in `src/Extensions/<Name>/`. In `OnPreInit`, it adds `StyleSheetFiles` and `ScriptFiles` entries that point at its `Assets/`. Those get injected into the main page.
- All rules are scoped under `@media (max-width: 768px)`, matching core's breakpoint. `layout.js` sets `isSmallWindow` when `innerWidth < 768`, or when the user forces it with the `layout_mobileDesktop` localStorage setting. JS is only for what CSS can't do.
- The desktop layout must be pixel-identical with the extension loaded. To verify, take screenshots at 1440x900 with and without it.

## Observed breakage (Mike's screenshots, 2026-12-13)

1. **Server -> Users:** the two-column layout (roles/users list | user detail panel) doesn't stack. The detail panel is clipped at the right edge, so the Delete/Impersonate/Change Password buttons and the OAuth field are cut off. The fix is to stack the columns under the breakpoint. Check the other Server subtabs (Backends, Server Configuration, Extensions, Logs) for the same pattern.
2. **Tab strips wrap onto multiple rows** at both levels: the top tabs (Simple/Generate/Comfy Workflow/Utilities/User/Server) and subtabs like Utilities -> Info/CLIP Tokenization/... On Utilities they eat about a third of the screen before any content. The fix is single-row, horizontally scrollable strips (`flex-wrap: nowrap; overflow-x: auto`) with a reduced font size and padding.
3. **Generate tab:** this has core's mobile treatment and is the least bad. The welcome/current-image area is oversized. Check against iOS issue #1207, where the prompt is unreadable while typing; Android has the on-screen keyboard plus a `visualViewport` resize. Don't fight core's swipe-panel mobile logic in `js/genpage/gentab/layout.js`.
4. **Comfy Workflow tab:** this embeds the ComfyUI frontend in an iframe. Swarm's overlay button panel ("Use This Workflow In Generate Tab", Save/Browse, MultiGPU, Quick Load) covers Comfy's own toolbar. In scope: start the overlay collapsed on mobile, or shrink it. Out of scope: anything inside Comfy's own frontend, which is a different project.
5. Sweep the User tab and the Simple tab for the same classes of bug.

## Done when

- Every top-level tab and subtab has been screenshotted at 412x915 before and after, saved under `.scratch/shots/{before,after}/`.
- There's no horizontal page overflow (`document.documentElement.scrollWidth <= innerWidth`) on any tab.
- Admin actions on the Users panel are reachable.
- The desktop at 1440x900 is unchanged.
- README: what the extension fixes, how to install it (`git clone` into `src/Extensions/`, then the update/rebuild script), and a list of fixes that are candidates for going upstream.

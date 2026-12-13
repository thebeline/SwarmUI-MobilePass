/**
 * Calm Dark theme behaviour for SwarmUI (MobilePass extension).
 *
 * Lifecycle: while the theme is off, the only thing running is one idempotent watcher on the theme
 * <link> elements in <head>. When the Calm Dark stylesheet applies, activate() turns on each feature
 * on its own: it checks that feature's prerequisites, runs it inside its own try/catch, and reports an
 * unsupported feature once with console.warn. Nothing here throws back into SwarmUI's startup.
 * Every listener belongs to the activation's AbortController, every observer handle is kept, and each
 * change to core markup registers an undo step, so deactivate() restores exactly what that
 * activation changed and cancels any pending frame or gesture.
 *
 * Spec: design/tokens.md, "Extension JS (complete list)". Line cites refer to SwarmUI v0.9.8.4 (a62f90d).
 */
class CalmDarkTheme {

    /** Holds state only; start() installs the theme-link watcher. */
    constructor() {
        /** localStorage key for the opt-in phone bottom navigation (off unless set to 'true'). */
        this.bottomNavKey = 'calm_dark_bottom_nav';
        /** The current activation (see activate()), or null while the theme is off. */
        this.session = null;
        /** The <head> observer that notices theme <link> swaps; created once. */
        this.headObserver = null;
        /** Feature names already reported as unsupported, so each is reported once per page load. */
        this.reported = new Set();
        /** The status/pager row under the image, created per activation (stage feature). */
        this.utilityRow = null;
        /** The text node of the right edge chip that shows the Batch count (edge chips feature). */
        this.rightChipLabel = null;
        /** The tracked single-finger swipe on the media: touch id, start point and body context; or null. */
        this.swipe = null;
        /** After a committed swipe, the one synthetic click to swallow: deadline and release point; or null. */
        this.suppressClick = null;
        /** Interrupt buttons this theme disabled while idle, re-enabled on exit (idle interrupt feature). */
        this.disabledByTheme = new Set();
        /** The peek's "Presets (n)" and "LoRAs (n)" buttons with their core wrapper and list (selection indicators feature). */
        this.selectionChips = [];
    }

    /** Returns true if the Calm Dark stylesheet is currently applied. */
    isThemeActive() {
        return getComputedStyle(document.documentElement).getPropertyValue('--cd-theme').trim() == 'calm-dark';
    }

    /** Installs the theme-link watcher (once) and syncs. Safe to call more than once. */
    start() {
        if (!this.headObserver) {
            this.headObserver = new MutationObserver((mutations) => this.onHeadMutation(mutations));
            this.headObserver.observe(document.head, { childList: true });
        }
        this.sync();
    }

    /** Re-syncs when core swaps theme <link>s (settings_editor.js:160-179); added sheets sync again once loaded. */
    onHeadMutation(mutations) {
        let changed = false;
        for (let mutation of mutations) {
            for (let node of mutation.addedNodes) {
                if (node.tagName == 'LINK') {
                    changed = true;
                    node.addEventListener('load', () => this.sync(), { once: true });
                }
            }
            for (let node of mutation.removedNodes) {
                if (node.tagName == 'LINK') {
                    changed = true;
                }
            }
        }
        if (changed) {
            this.sync();
        }
    }

    /** Activates or deactivates to match the applied stylesheet. Never throws. */
    sync() {
        try {
            let active = this.isThemeActive();
            if (active && !this.session) {
                this.activate();
            }
            else if (!active && this.session) {
                this.deactivate();
            }
        }
        catch (e) {
            this.report('lifecycle', e);
        }
    }

    /** Logs one console warning per feature per page load. */
    report(name, detail) {
        if (this.reported.has(name)) {
            return;
        }
        this.reported.add(name);
        console.warn(`Calm Dark: "${name}" is turned off on this page:`, detail);
    }

    /** Turns every supported feature on, each isolated from the others. A live session is torn down first. */
    activate() {
        if (this.session) {
            this.deactivate();
        }
        let controller = new AbortController();
        this.session = { controller: controller, signal: controller.signal, observers: [], undo: [], features: [], frame: 0 };
        for (let feature of this.getFeatures()) {
            let missing = null;
            try {
                missing = feature.missing();
            }
            catch (e) {
                missing = e;
            }
            if (missing) {
                this.report(feature.name, missing);
                continue;
            }
            try {
                feature.on();
                this.session.features.push(feature);
            }
            catch (e) {
                // Whatever it managed to change before failing is already on the undo list.
                this.report(feature.name, e);
            }
        }
        this.refresh();
        this.relayout();
    }

    /** Removes everything this activation added and restores what it changed, newest first. */
    deactivate() {
        let session = this.session;
        this.session = null;
        session.controller.abort();
        for (let observer of session.observers) {
            observer.disconnect();
        }
        if (session.frame) {
            cancelAnimationFrame(session.frame);
        }
        for (let i = session.undo.length - 1; i >= 0; i--) {
            try {
                session.undo[i]();
            }
            catch (e) {
                this.report('restore', e);
            }
        }
        this.relayout();
    }

    /** The feature list. Each entry: name, missing() (a reason string or null), on(), optional refresh(). */
    getFeatures() {
        return [
            { name: 'stage status and pager', missing: () => this.missingStage(), on: () => this.onStage(), refresh: () => this.updateUtilityRow() },
            { name: 'stage swipe', missing: () => this.missingSwipe(), on: () => this.onSwipe() },
            { name: 'edge chips', missing: () => this.missingEdgeHints(), on: () => this.onEdgeHints(), refresh: () => this.updateEdgeHintCount() },
            { name: 'keyboard controls', missing: () => null, on: () => this.onKeyboardControls() },
            { name: 'idle interrupt', missing: () => this.missingInterrupt(), on: () => this.onInterrupt() },
            { name: 'status bar layout', missing: () => this.missingStatusBar(), on: () => this.onStatusBar() },
            { name: 'bottom navigation', missing: () => this.missingBottomNav(), on: () => this.onBottomNav() },
            { name: 'selection indicators', missing: () => this.missingSelectionChips(), on: () => this.onSelectionChips(), refresh: () => this.updateSelectionChips() },
            { name: 'user admin selection', missing: () => this.missingUserAdmin(), on: () => this.onUserAdmin() }
        ];
    }

    /* ===== Shared helpers: everything they do is owned by the current session. ===== */

    /** Returns the name of the first missing global function or element id, or null if all exist. */
    findMissing(functions, ids) {
        for (let name of functions) {
            let parts = name.split('.');
            let value = window[parts[0]];
            if (parts.length > 1 && value) {
                value = value[parts[1]];
            }
            if (typeof value != 'function') {
                return `${name}()`;
            }
        }
        for (let id of ids) {
            if (!document.getElementById(id)) {
                return `#${id}`;
            }
        }
        return null;
    }

    /** Adds a listener owned by this activation. */
    listen(target, type, handler, options = {}) {
        target.addEventListener(type, handler, Object.assign({}, options, { signal: this.session.signal }));
    }

    /** Creates a MutationObserver owned by this activation. */
    observe(target, options, callback) {
        let observer = new MutationObserver(callback);
        observer.observe(target, options);
        this.session.observers.push(observer);
        return observer;
    }

    /** Registers an undo step for this activation. */
    onUndo(step) {
        this.session.undo.push(step);
    }

    /** Sets an attribute, restoring the previous value (or absence) on deactivation. */
    setOwnedAttribute(elem, name, value) {
        let previous = elem.getAttribute(name);
        elem.setAttribute(name, value);
        this.onUndo(() => {
            if (previous == null) {
                elem.removeAttribute(name);
            }
            else {
                elem.setAttribute(name, previous);
            }
        });
    }

    /** Adds a class to the body, removed on deactivation. */
    setOwnedBodyClass(name, on) {
        document.body.classList.toggle(name, on);
        this.onUndo(() => document.body.classList.remove(name));
    }

    /** Inserts a node this script created; it is removed on deactivation. */
    ownNode(node) {
        this.onUndo(() => node.remove());
        return node;
    }

    /** Coalesces refreshes from several observers into one per frame. */
    queueRefresh() {
        let session = this.session;
        if (!session || session.frame) {
            return;
        }
        session.frame = requestAnimationFrame(() => {
            session.frame = 0;
            if (this.session == session) {
                this.refresh();
            }
        });
    }

    /** Runs each active feature's refresh, isolated from the others. */
    refresh() {
        if (!this.session) {
            return;
        }
        for (let feature of this.session.features) {
            if (!feature.refresh) {
                continue;
            }
            try {
                feature.refresh();
            }
            catch (e) {
                this.report(feature.name, e);
            }
        }
    }

    /** Re-runs core's layout (layout.js:664) after a change to theme geometry. */
    relayout() {
        try {
            if (typeof genTabLayout != 'undefined' && genTabLayout && typeof genTabLayout.reapplyPositions == 'function') {
                genTabLayout.reapplyPositions();
            }
        }
        catch (e) {
            this.report('layout', e);
        }
    }

    /** Gives a click-only element button semantics and Enter/Space activation, restored on deactivation. */
    makeKeyboardButton(elem, label) {
        if (!elem || elem.tagName == 'BUTTON') {
            return;
        }
        this.setOwnedAttribute(elem, 'role', 'button');
        this.setOwnedAttribute(elem, 'tabindex', '0');
        if (label) {
            this.setOwnedAttribute(elem, 'aria-label', label);
        }
        this.listen(elem, 'keydown', (e) => this.onButtonKey(e, elem));
    }

    /** Enter/Space activates a role=button element, as a native button would. */
    onButtonKey(e, elem) {
        if (e.target == elem && (e.key == 'Enter' || e.key == ' ')) {
            e.preventDefault();
            elem.click();
        }
    }

    /* ===== Stage: status label and pager (tokens.md: Progress and status; Phone swipe, Counter) ===== */

    missingStage() {
        return this.findMissing(['shiftToNextImagePreview', 'createDiv', 'translate'], ['current_image', 'current_image_batch']);
    }

    /** Watches the stage and batch so the row follows the selected result and its progress. */
    onStage() {
        let queue = () => this.queueRefresh();
        this.observe(document.getElementById('current_image'), { childList: true, subtree: true }, queue);
        this.observe(document.getElementById('current_image_batch'), { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] }, queue);
        this.listen(window, 'resize', queue);
        this.onUndo(() => {
            if (this.utilityRow) {
                this.utilityRow.remove();
                this.utilityRow = null;
            }
        });
    }

    /** The one status string: tracked workflow progress of the selected result only. Queue and model loading stay in core's aggregate queue text (main.js:86-93). */
    computeStatus() {
        let img = document.getElementById('current_image_img');
        let batchId = img ? img.dataset.batch_id : null;
        if (!batchId || batchId == 'history') {
            return '';
        }
        for (let block of document.getElementById('current_image_batch').getElementsByClassName('image-block')) {
            if (block.dataset.batch_id != batchId) {
                continue;
            }
            // Core keeps this bar only while the result is tracked and in flight (generatehandler.js:238-258).
            let overall = block.querySelector('.image-preview-progress-overall');
            let percent = overall && overall.style.width ? parseFloat(overall.style.width) : 0;
            return percent > 0 ? `${translate('Workflow')} ${Math.round(percent)}%` : '';
        }
        return '';
    }

    /** The media source string core compares when shifting (currentimagehandler.js:787-793), guarded for a video with no <source>. */
    getMediaSrc(elem) {
        if (elem.tagName == 'VIDEO') {
            let source = elem.querySelector('source');
            return source ? source.src : (elem.currentSrc || elem.src);
        }
        return elem.src;
    }

    /** The list core navigates with shiftToNextImagePreview (currentimagehandler.js:742-826): index, total and whether it cycles. */
    getNavigableList() {
        let img = document.getElementById('current_image_img');
        if (!img) {
            return null;
        }
        let cycles = typeof getUserSetting == 'function' ? `${getUserSetting('ui.imageshiftingcycles', 'true')}` == 'true' : true;
        if (img.dataset.batch_id == 'history') {
            if (typeof lastHistoryImageDiv == 'undefined' || !lastHistoryImageDiv || !lastHistoryImageDiv.parentElement) {
                return null;
            }
            let divs = [...lastHistoryImageDiv.parentElement.children].filter(div => div.classList.contains('image-block') || div.classList.contains('model-block'));
            return { index: divs.indexOf(lastHistoryImageDiv), total: divs.length, cycles: cycles };
        }
        let imgs = [...document.getElementById('current_image_batch').getElementsByClassName('image-block-img-inner')].filter(i => !i.closest('.image-block-placeholder'));
        let current = this.getMediaSrc(img);
        return { index: imgs.findIndex(i => this.getMediaSrc(i) == current), total: imgs.length, cycles: cycles };
    }

    /** Builds the utility row once per activation: one status node and the pager. */
    buildUtilityRow() {
        let row = createDiv('cd_utility_row', 'cd-utility-row');
        let status = document.createElement('span');
        status.className = 'cd-status';
        status.setAttribute('role', 'status');
        let pager = document.createElement('span');
        pager.className = 'cd-pager';
        pager.innerHTML = `<button type="button" class="cd-pager-button cd-pager-prev"><span aria-hidden="true">&#x2039;</span></button><span class="cd-pager-count"></span><button type="button" class="cd-pager-button cd-pager-next"><span aria-hidden="true">&#x203A;</span></button>`;
        let prev = pager.querySelector('.cd-pager-prev');
        let next = pager.querySelector('.cd-pager-next');
        prev.setAttribute('aria-label', translate('Previous image'));
        next.setAttribute('aria-label', translate('Next image'));
        prev.addEventListener('click', (e) => this.onPagerClick(e, false));
        next.addEventListener('click', (e) => this.onPagerClick(e, true));
        row.append(status, pager);
        return row;
    }

    /** Steps the selection like core's arrow keys, without opening the full view. */
    onPagerClick(e, next) {
        e.stopPropagation();
        shiftToNextImagePreview(next);
    }

    /** Places and fills the utility row: first thing below the pixels. Core rebuilds the extras wrapper on each image (currentimagehandler.js:1082-1084), so the row is re-inserted. */
    updateUtilityRow() {
        let stage = document.getElementById('current_image');
        let extras = document.getElementById('current-image-extras-wrapper');
        if (!extras || !stage.contains(extras)) {
            if (this.utilityRow) {
                this.utilityRow.remove();
            }
            return;
        }
        if (!this.utilityRow) {
            this.utilityRow = this.buildUtilityRow();
        }
        if (extras.firstChild != this.utilityRow) {
            extras.prepend(this.utilityRow);
        }
        let status = this.computeStatus();
        let statusElem = this.utilityRow.querySelector('.cd-status');
        if (statusElem.textContent != status) {
            statusElem.textContent = status;
        }
        let list = genTabLayout.isSmallWindow ? this.getNavigableList() : null;
        let showPager = !!list && list.index >= 0 && list.total > 1;
        let pager = this.utilityRow.querySelector('.cd-pager');
        pager.hidden = !showPager;
        if (showPager) {
            let text = `${list.index + 1} / ${list.total}`;
            let count = pager.querySelector('.cd-pager-count');
            if (count.textContent != text) {
                count.textContent = text;
            }
            pager.querySelector('.cd-pager-prev').disabled = !list.cycles && list.index == 0;
            pager.querySelector('.cd-pager-next').disabled = !list.cycles && list.index == list.total - 1;
        }
        this.utilityRow.hidden = !showPager && !status;
    }

    /* ===== Stage swipe: release-to-select on the media only (tokens.md: Phone swipe) ===== */

    missingSwipe() {
        if (typeof genTabLayout == 'undefined' || !genTabLayout || typeof genTabLayout.areAllMobilePanelsShut != 'function') {
            return 'genTabLayout.areAllMobilePanelsShut()';
        }
        return this.findMissing(['shiftToNextImagePreview'], ['current_image']);
    }

    /** Passive listeners on the stage; core's own document handlers are left alone (layout.js:1041-1142). */
    onSwipe() {
        let stage = document.getElementById('current_image');
        this.swipe = null;
        this.suppressClick = null;
        this.listen(stage, 'touchstart', (e) => this.onTouchStart(e), { passive: true });
        this.listen(stage, 'touchmove', (e) => this.onTouchMove(e), { passive: true });
        this.listen(stage, 'touchend', (e) => this.onTouchEnd(e), { passive: true });
        this.listen(stage, 'touchcancel', () => this.cancelSwipe(), { passive: true });
        this.listen(stage, 'click', (e) => this.onStageClick(e), { capture: true });
        this.onUndo(() => {
            this.swipe = null;
            this.suppressClick = null;
        });
    }

    /** Body classes whose change mid-gesture means another surface took over (panels, IME, modals). */
    getGestureContext() {
        let classes = document.body.classList;
        return ['mobile-panel-left-open', 'mobile-panel-right-open', 'mobile-panel-bottom-open', 'mobile-keyboard-open', 'modal-open'].filter(c => classes.contains(c)).join(' ');
    }

    /** True if a stage swipe may select another image right now. */
    canSwipe() {
        return genTabLayout.isSmallWindow && genTabLayout.areAllMobilePanelsShut() && this.getGestureContext() == '';
    }

    /** True if the touch starts on the selected media itself, and not on a video's own control strip. */
    isMediaTouch(target, touch) {
        let media = target && target.closest ? target.closest('#current_image_img') : null;
        if (!media) {
            return false;
        }
        if (media.tagName == 'VIDEO' && media.controls) {
            let rect = media.getBoundingClientRect();
            return touch.clientY < rect.bottom - 56;
        }
        return true;
    }

    /** Records a single-finger start on the media in the centre two-thirds; the outer sixths belong to core (layout.js:501-506). */
    onTouchStart(e) {
        this.swipe = null;
        if (e.touches.length != 1 || !this.canSwipe()) {
            return;
        }
        let touch = e.changedTouches[0];
        let width = window.innerWidth;
        if (touch.clientX <= width / 6 || touch.clientX >= width * 5 / 6 || !this.isMediaTouch(e.target, touch)) {
            return;
        }
        this.swipe = { id: touch.identifier, x: touch.clientX, y: touch.clientY, context: this.getGestureContext() };
    }

    /** A second finger, or a panel/IME change mid-gesture, cancels the swipe. */
    onTouchMove(e) {
        if (this.swipe && (e.touches.length != 1 || this.getGestureContext() != this.swipe.context)) {
            this.cancelSwipe();
        }
    }

    cancelSwipe() {
        this.swipe = null;
    }

    /** Selects the next or previous image on release, if the tracked finger moved far and flat enough. */
    onTouchEnd(e) {
        let swipe = this.swipe;
        this.swipe = null;
        if (!swipe || e.touches.length > 0 || !this.canSwipe() || this.getGestureContext() != swipe.context) {
            return;
        }
        let touch = null;
        for (let candidate of e.changedTouches) {
            if (candidate.identifier == swipe.id) {
                touch = candidate;
            }
        }
        if (!touch) {
            return;
        }
        let dx = touch.clientX - swipe.x;
        let dy = touch.clientY - swipe.y;
        if (Math.abs(dx) < 48 || Math.abs(dx) < 1.5 * Math.abs(dy)) {
            return;
        }
        if (shiftToNextImagePreview(dx < 0)) {
            // Only the one synthetic click a browser may still send for this touch is suppressed.
            this.suppressClick = { until: Date.now() + 400, x: touch.clientX, y: touch.clientY };
        }
    }

    /** Swallows at most one click: on the media, near the swipe's release point, shortly after it. */
    onStageClick(e) {
        let pending = this.suppressClick;
        if (!pending) {
            return;
        }
        this.suppressClick = null;
        let near = Math.abs(e.clientX - pending.x) < 24 && Math.abs(e.clientY - pending.y) < 24;
        if (Date.now() < pending.until && near && e.target.closest && e.target.closest('#current_image_img')) {
            e.preventDefault();
            e.stopPropagation();
        }
    }

    /* ===== Edge chips (tokens.md: Targets, Semantics; core hints at layout.js:589-596) ===== */

    missingEdgeHints() {
        return this.findMissing(['translate'], ['mobile_edge_hint_left', 'mobile_edge_hint_right', 'current_image_batch']);
    }

    /** Labels both chips, keeping core's own glyph nodes (hidden from assistive tech) and restoring them on exit. */
    onEdgeHints() {
        this.decorateEdgeHint(document.getElementById('mobile_edge_hint_left'), translate('Params'), false);
        this.rightChipLabel = this.decorateEdgeHint(document.getElementById('mobile_edge_hint_right'), translate('Batch'), true);
        this.onUndo(() => {
            this.rightChipLabel = null;
        });
    }

    /** Wraps a hint's original child nodes in an aria-hidden glyph span and adds a text label; returns the label. */
    decorateEdgeHint(hint, text, labelFirst) {
        let glyph = document.createElement('span');
        glyph.className = 'cd-chip-glyph';
        glyph.setAttribute('aria-hidden', 'true');
        let originals = [...hint.childNodes];
        glyph.append(...originals);
        let label = document.createElement('span');
        label.className = 'cd-chip-label';
        label.textContent = text;
        if (labelFirst) {
            hint.append(label, glyph);
        }
        else {
            hint.append(glyph, label);
        }
        this.onUndo(() => {
            label.remove();
            glyph.replaceWith(...originals);
        });
        this.makeKeyboardButton(hint, null);
        return label;
    }

    /** Shows the number of Batch tiles on the right chip; it is part of the chip's accessible name. */
    updateEdgeHintCount() {
        if (!this.rightChipLabel) {
            return;
        }
        let count = document.getElementById('current_image_batch').getElementsByClassName('image-block').length;
        let text = count > 0 ? `${translate('Batch')} ${count}` : translate('Batch');
        if (this.rightChipLabel.textContent != text) {
            this.rightChipLabel.textContent = text;
        }
    }

    /* ===== Click-only core controls the theme styles as buttons (tokens.md: Targets, Semantics) ===== */

    /** The "+" (GenerateTab.cshtml:103), filter clear icons (:17; ServerTab.cshtml:347), Quick Tools (:143) and the Batch gear (:55). */
    onKeyboardControls() {
        let label = (text) => typeof translate == 'function' ? translate(text) : text;
        this.makeKeyboardButton(document.getElementById('alt_text_add_button'), label('Add to prompt'));
        this.makeKeyboardButton(document.getElementById('clear_input_icon'), label('Clear filter'));
        this.makeKeyboardButton(document.getElementById('admin_user_clear_input_icon'), label('Clear filter'));
        this.makeKeyboardButton(document.getElementById('quicktools-button'), null);
        this.makeKeyboardButton(document.querySelector('#Image-Batch-Tab .batch-gear-button'), label('Batch options'));
    }

    /* ===== Idle Interrupt is really disabled (tokens.md: States, Interrupt) ===== */

    missingInterrupt() {
        return this.findMissing([], ['alt_interrupt_button']);
    }

    /** Core only toggles .interrupt-button-none (main.js:80-81); mirror it onto the native disabled state. */
    onInterrupt() {
        this.disabledByTheme = new Set();
        let buttons = ['alt_interrupt_button', 'simple_interrupt_button'].map(id => document.getElementById(id)).filter(b => b);
        for (let button of buttons) {
            this.observe(button, { attributes: true, attributeFilter: ['class'] }, () => this.syncInterrupt(button));
            this.syncInterrupt(button);
        }
        this.onUndo(() => {
            for (let button of this.disabledByTheme) {
                button.disabled = false;
            }
            this.disabledByTheme.clear();
        });
    }

    /** Disables an idle Interrupt; re-enables only buttons this theme disabled. */
    syncInterrupt(button) {
        let idle = button.classList.contains('interrupt-button-none');
        if (idle && !button.disabled) {
            button.disabled = true;
            this.disabledByTheme.add(button);
        }
        else if (!idle && this.disabledByTheme.has(button)) {
            button.disabled = false;
            this.disabledByTheme.delete(button);
        }
    }

    /* ===== In-flow status bar: re-run core's layout when it changes height ===== */

    missingStatusBar() {
        if (typeof ResizeObserver != 'function') {
            return 'ResizeObserver';
        }
        return this.findMissing([], ['top_status_bar']);
    }

    /** The status bar sits in flow above the tabs (calm-dark.css), so core's rootTop moves with it (layout.js:688). */
    onStatusBar() {
        let bar = document.getElementById('top_status_bar');
        let lastHeight = bar.offsetHeight;
        let observer = new ResizeObserver(() => {
            let height = bar.offsetHeight;
            if (height != lastHeight) {
                lastHeight = height;
                this.relayout();
            }
        });
        observer.observe(bar);
        this.session.observers.push(observer);
    }

    /* ===== Opt-in phone bottom navigation (tokens.md: Phone geometry contract) ===== */

    missingBottomNav() {
        if (typeof genTabLayout == 'undefined' || !genTabLayout || typeof genTabLayout.openMobilePanel != 'function') {
            return 'genTabLayout.openMobilePanel()';
        }
        return this.findMissing(['translate'], ['toptablist', 'bottom_info_bar']);
    }

    /** True if the user opted in on this device. */
    isBottomNavWanted() {
        try {
            return localStorage.getItem(this.bottomNavKey) == 'true';
        }
        catch (e) {
            return false;
        }
    }

    /** Library button, the opt-in toggle, the one derived nav-visible state, and the nav's touch boundary. */
    onBottomNav() {
        this.setOwnedBodyClass('cd-bottom-nav', this.isBottomNavWanted());
        this.onUndo(() => document.body.classList.remove('cd-nav-visible'));
        let library = document.createElement('button');
        library.type = 'button';
        library.className = 'cd-library-button';
        library.textContent = translate('Library');
        library.addEventListener('click', () => genTabLayout.openMobilePanel('bottom'));
        document.getElementById('bottom_info_bar').appendChild(this.ownNode(library));
        this.buildNavToggle();
        // Everything that can change whether the nav shows: panel/IME/layout body classes and focus.
        this.observe(document.body, { attributes: true, attributeFilter: ['class'] }, () => this.updateNavVisible());
        this.listen(document, 'focusin', () => this.updateNavVisible());
        this.listen(document, 'focusout', () => this.queueNavVisible());
        // Core's document touch handler treats #toptablist as collapsible top chrome and may start the
        // library-sheet gesture near the bottom edge (layout.js:507,1041-1064). While the nav is the fixed
        // bottom bar, its touches stop at the nav. Native horizontal scrolling and clicks are unaffected.
        this.listen(document.getElementById('toptablist'), 'touchstart', (e) => this.onNavTouchStart(e), { passive: true });
        this.updateNavVisible();
    }

    /** The opt-in checkbox under core's Mobile/Desktop Layout selector (UserTab.cshtml:170-174); optional.
     * The selector sits in a p.translate that core's first translation pass re-parses through innerHTML
     * (translator.js:109-127), which would replace the toggle with a listener-less copy that teardown
     * can't find. So it goes after that translated block, never inside it. */
    buildNavToggle() {
        let selector = document.getElementById('mobile_desktop_layout_selector');
        if (!selector) {
            return;
        }
        // Never leave two toggles sharing #cd_bottom_nav_toggle, whatever left a copy behind.
        for (let stale of document.querySelectorAll('.cd-nav-toggle')) {
            stale.remove();
        }
        let wrap = document.createElement('div');
        wrap.className = 'cd-nav-toggle';
        wrap.innerHTML = `<label><input type="checkbox" id="cd_bottom_nav_toggle" autocomplete="off"> <b></b></label><br><span class="cd-nav-toggle-hint"></span>`;
        wrap.querySelector('b').textContent = translate('Phone bottom navigation (Calm Dark)');
        wrap.querySelector('.cd-nav-toggle-hint').textContent = translate('Off by default. Moves the main tabs to the bottom of the screen in mobile layout mode. Saved on this device only.');
        let box = wrap.querySelector('input');
        box.checked = this.isBottomNavWanted();
        box.addEventListener('change', () => this.onNavToggle(box.checked));
        (selector.closest('.translate') || selector).after(this.ownNode(wrap));
    }

    /** Saves the opt-in and applies it straight away. */
    onNavToggle(on) {
        try {
            localStorage.setItem(this.bottomNavKey, `${on}`);
        }
        catch (e) {
            this.report('bottom navigation setting', e);
        }
        document.body.classList.toggle('cd-bottom-nav', on);
        this.updateNavVisible();
    }

    /** True while a text-entry control has focus (the IME fallback; a select does not open a keyboard). */
    isTextEntryFocused() {
        let elem = document.activeElement;
        if (!elem || elem == document.body) {
            return false;
        }
        if (elem.isContentEditable || elem.tagName == 'TEXTAREA') {
            return true;
        }
        if (elem.tagName != 'INPUT') {
            return false;
        }
        return !['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'file', 'color', 'image', 'hidden'].includes((elem.getAttribute('type') || 'text').toLowerCase());
    }

    /** Focus moves through body between two fields; decide on the next frame. */
    queueNavVisible() {
        requestAnimationFrame(() => {
            if (this.session) {
                this.updateNavVisible();
            }
        });
    }

    /** The one derived state: body.cd-nav-visible drives the nav's placement, its space reservation and the Save footer offset. */
    updateNavVisible() {
        let classes = document.body.classList;
        let visible = classes.contains('cd-bottom-nav') && classes.contains('small-window')
            && !classes.contains('mobile-panel-bottom-open') && !classes.contains('mobile-keyboard-open') && !this.isTextEntryFocused();
        if (classes.contains('cd-nav-visible') != visible) {
            classes.toggle('cd-nav-visible', visible);
            this.relayout();
        }
    }

    /** Keeps nav touches out of core's document-level panel/top-bar gesture handler while the nav is shown. */
    onNavTouchStart(e) {
        if (document.body.classList.contains('cd-nav-visible')) {
            e.stopPropagation();
        }
    }

    /* ===== Peek selection indicators: "Presets (n)" and "LoRAs (n)" open the sheet on that tab ===== */

    missingSelectionChips() {
        if (typeof genTabLayout == 'undefined' || !genTabLayout || typeof genTabLayout.openMobilePanel != 'function') {
            return 'genTabLayout.openMobilePanel()';
        }
        return this.findMissing(['translate'], ['bottom_info_bar', 'current_presets_wrapper', 'current_preset_list_view', 'current_loras_wrapper', 'current_lora_list_view']);
    }

    /** One button after each core wrapper (GenerateTab.cshtml:161-162). Core shows a wrapper by writing its inline display (presets.js:419, loras.js:256) and rebuilds its rows (presets.js:367-392, loras.js:105-257); both are watched. */
    onSelectionChips() {
        this.selectionChips = [];
        let groups = [
            ['current_presets_wrapper', 'current_preset_list_view', '#Presets-Tab', translate('Presets')],
            ['current_loras_wrapper', 'current_lora_list_view', '#Loras-Tab', translate('LoRAs')]
        ];
        for (let [wrapperId, listId, href, label] of groups) {
            let wrapper = document.getElementById(wrapperId);
            let list = document.getElementById(listId);
            let chip = document.createElement('button');
            chip.type = 'button';
            chip.className = 'cd-peek-chip';
            chip.hidden = true;
            chip.addEventListener('click', () => this.openLibraryTab(href));
            wrapper.after(this.ownNode(chip));
            this.selectionChips.push({ chip: chip, wrapper: wrapper, list: list, label: label });
            this.observe(wrapper, { attributes: true, attributeFilter: ['style'] }, () => this.updateSelectionChips());
            this.observe(list, { childList: true }, () => this.updateSelectionChips());
        }
        this.listen(document.getElementById('bottom_info_bar'), 'keydown', (e) => this.onRemoveKey(e));
        this.onUndo(() => {
            this.selectionChips = [];
            for (let button of document.querySelectorAll('#bottom_info_bar .preset-remove-button[data-cd-button]')) {
                for (let name of ['role', 'tabindex', 'aria-label', 'data-cd-button']) {
                    button.removeAttribute(name);
                }
            }
        });
        this.updateSelectionChips();
    }

    /** Shows each button only while core shows its wrapper, with core's row count; labels the click-only remove controls. */
    updateSelectionChips() {
        for (let group of this.selectionChips) {
            let rows = [...group.list.getElementsByClassName('preset-in-list')];
            let count = group.wrapper.style.display == 'none' ? 0 : rows.length;
            let text = `${group.label} (${count})`;
            if (group.chip.textContent != text) {
                group.chip.textContent = text;
            }
            group.chip.hidden = count == 0;
            for (let row of rows) {
                this.markRemoveButton(row);
            }
        }
    }

    /** Core's remove control is a click-only div (presets.js:383-390, loras.js:163-169); give it button semantics and the row's name. */
    markRemoveButton(row) {
        let button = row.querySelector('.preset-remove-button');
        if (!button || button.dataset.cdButton) {
            return;
        }
        let nameElem = row.querySelector('.lora-name');
        let name = nameElem ? nameElem.textContent : (row.firstChild && row.firstChild.nodeType == Node.TEXT_NODE ? row.firstChild.textContent : '');
        button.dataset.cdButton = 'true';
        button.setAttribute('role', 'button');
        button.setAttribute('tabindex', '0');
        button.setAttribute('aria-label', `${translate('Remove')} ${name}`.trim());
    }

    /** Enter/Space on a focused remove control clicks it. */
    onRemoveKey(e) {
        let button = e.target.closest ? e.target.closest('.preset-remove-button[data-cd-button]') : null;
        if (button && e.target == button) {
            this.onButtonKey(e, button);
        }
    }

    /** Opens the library sheet on a tab. Clicking core's own tab link selects it, and core's handler opens the sheet (layout.js:1143-1154). */
    openLibraryTab(href) {
        let tab = document.querySelector(`#bottombartabcollection a[href="${href}"]`);
        if (tab) {
            tab.click();
        }
        if (genTabLayout.isSmallWindow && !document.body.classList.contains('mobile-panel-bottom-open')) {
            genTabLayout.openMobilePanel('bottom');
        }
    }

    /* ===== Server > Users: the shown user/role row gets the selection marker (tokens.md: U4, U6) ===== */

    missingUserAdmin() {
        if (typeof userAdminManager == 'undefined' || !userAdminManager) {
            return 'userAdminManager';
        }
        return this.findMissing([], ['manage_users_leftbox_content_userlist', 'manage_users_leftbox_content_rolelist', 'manage_users_rightbox_content']);
    }

    /** Re-marks on each detail commit (the right box is replaced once the shown user/role is set, servertab.js:166-198,281-348) and each list rebuild (:137-145,490-498). */
    onUserAdmin() {
        let mark = () => this.markUserAdminSelection();
        this.observe(document.getElementById('manage_users_rightbox_content'), { childList: true }, mark);
        this.observe(document.getElementById('manage_users_leftbox_content_userlist'), { childList: true }, mark);
        this.observe(document.getElementById('manage_users_leftbox_content_rolelist'), { childList: true }, mark);
        this.listen(document.getElementById('manage_users_leftbox'), 'keydown', (e) => this.onAdminRowKey(e));
        this.onUndo(() => this.clearUserAdminMarks());
        mark();
    }

    /** Pairs list rows with stable IDs: core builds rows in key order with the ID (users) or role name (roles) as text, so an in-order walk maps each row to its ID even when filtered. */
    pairRowsWithIds(list, ids, nameOf) {
        let rows = list.getElementsByClassName('admin-user-manage-name');
        let pairs = [];
        let i = 0;
        for (let row of rows) {
            while (i < ids.length && nameOf(ids[i]) != row.textContent) {
                i++;
            }
            if (i >= ids.length) {
                break;
            }
            pairs.push([row, ids[i]]);
            i++;
        }
        return pairs;
    }

    /** Sets .cd-selected and aria-current on the shown row, and keyboard semantics on every row. */
    markUserAdminSelection() {
        let manager = userAdminManager;
        let users = Array.isArray(manager.userNames) ? manager.userNames : [];
        let roles = manager.roles && typeof manager.roles == 'object' ? manager.roles : {};
        let lists = [
            [document.getElementById('manage_users_leftbox_content_userlist'), users, (id) => id, manager.displayedUser],
            [document.getElementById('manage_users_leftbox_content_rolelist'), Object.keys(roles), (id) => roles[id] ? roles[id].name : null, manager.displayedRole]
        ];
        for (let [list, ids, nameOf, shown] of lists) {
            for (let [row, id] of this.pairRowsWithIds(list, ids, nameOf)) {
                let selected = shown != null && id == shown;
                row.classList.toggle('cd-selected', selected);
                row.setAttribute('role', 'button');
                row.setAttribute('tabindex', '0');
                if (selected) {
                    row.setAttribute('aria-current', 'true');
                }
                else {
                    row.removeAttribute('aria-current');
                }
            }
        }
    }

    /** Enter/Space on a focused admin row clicks it (rows are click-only divs, servertab.js:141,496). */
    onAdminRowKey(e) {
        let row = e.target.closest ? e.target.closest('.admin-user-manage-name[role="button"]') : null;
        if (row && e.target == row) {
            this.onButtonKey(e, row);
        }
    }

    /** Removes what markUserAdminSelection added to core's rows. */
    clearUserAdminMarks() {
        for (let row of document.querySelectorAll('#manage_users_leftbox .admin-user-manage-name')) {
            row.classList.remove('cd-selected');
            row.removeAttribute('role');
            row.removeAttribute('tabindex');
            row.removeAttribute('aria-current');
        }
    }
}

let calmDarkTheme = new CalmDarkTheme();

// One-time cleanup: an earlier build kept a first-run History height sentinel here. Only that key is removed;
// SwarmUI's own barspot_* layout state is never touched.
try {
    localStorage.removeItem('calm_dark_history_default_applied');
}
catch (e) {
    console.warn('Calm Dark: could not clear an old localStorage key', e);
}

/** Starts the watcher once SwarmUI's session is ready (main.js:987-992); never throws into core startup. */
function calmDarkStart() {
    try {
        calmDarkTheme.start();
    }
    catch (e) {
        console.warn('Calm Dark: theme behaviour is off on this page:', e);
    }
}

if (typeof swarmHasLoaded != 'undefined' && swarmHasLoaded) {
    calmDarkStart();
}
else if (typeof sessionReadyCallbacks != 'undefined' && Array.isArray(sessionReadyCallbacks)) {
    sessionReadyCallbacks.push(calmDarkStart);
}
else {
    console.warn('Calm Dark: SwarmUI session hook not found; theme behaviour is off on this page.');
}

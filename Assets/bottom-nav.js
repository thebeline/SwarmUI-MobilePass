/** Theme-independent phone bottom navigation and library peek for Mobile Pass. */
class MobilePassBottomNav {
    /** Holds the preference and the current mobile activation, if any. */
    constructor() {
        this.mode = null;
        this.setting = null;
        this.bodyObserver = null;
        this.session = null;
    }

    /** Starts after core has a session and has applied permissions (main.js:987-992). */
    start() {
        if (this.bodyObserver || !document.getElementById('toptablist') || !document.getElementById('bottom_info_bar')) {
            return;
        }
        this.cleanObsoleteSettings();
        for (let stale of document.querySelectorAll('.cd-nav-toggle')) {
            stale.remove();
        }
        this.buildSetting();
        this.bodyObserver = new MutationObserver(() => this.sync());
        this.bodyObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });
        // Wait for the first answer before changing the layout so a saved Never does not flash Auto.
        genericRequest('MobilePassGetBottomNav', {}, data => this.applyMode(data.mode), 0, () => this.applyMode('auto'));
    }

    /** Removes only obsolete extension keys, never core's barspot_* state. */
    cleanObsoleteSettings() {
        try {
            localStorage.removeItem('calm_dark_history_default_applied');
            localStorage.removeItem('calm_dark_bottom_nav');
        }
        catch (e) {
            console.warn('Mobile Pass: could not clear old localStorage keys', e);
        }
    }

    /** Adds a standalone setting outside the translated block (UserTab.cshtml:162-178; translator.js:109-127). */
    buildSetting() {
        let layout = document.getElementById('mobile_desktop_layout_selector');
        if (!layout || !permissions.hasPermission('edit_user_settings')) {
            return;
        }
        let row = document.createElement('p');
        let label = document.createElement('label');
        label.textContent = `${translate('Bottom navigation (phone layout)')}: `;
        let select = document.createElement('select');
        select.autocomplete = 'off';
        select.disabled = true;
        select.add(new Option(translate('Auto'), 'auto'));
        select.add(new Option(translate('Never'), 'never'));
        select.addEventListener('change', () => this.saveSetting());
        label.append(select);
        row.append(label);
        (layout.closest('.translate') || layout).after(row);
        this.setting = select;
    }

    /** Commits a change independently of core's settings editor; rolls back the control on failure. */
    saveSetting() {
        let select = this.setting;
        select.disabled = true;
        genericRequest('MobilePassSetBottomNav', { mode: select.value }, data => this.applyMode(data.mode), 0, error => {
            this.applyMode(this.mode);
            showError(error);
        });
    }

    /** Applies the server answer, using Auto for unset or unreadable preferences. */
    applyMode(mode) {
        this.mode = mode == 'never' ? 'never' : 'auto';
        if (this.setting) {
            this.setting.value = this.mode;
            this.setting.disabled = false;
        }
        this.sync();
    }

    /** Owns all peek and navigation changes only while enabled in core's Mobile layout. */
    sync() {
        let enabled = this.mode == 'auto' && document.body.classList.contains('small-window');
        if (!enabled) {
            if (this.session) {
                this.deactivate();
            }
            return;
        }
        if (!this.session) {
            try {
                this.activate();
            }
            catch (e) {
                this.deactivate();
                this.bodyObserver.disconnect();
                console.warn('Mobile Pass: phone bottom navigation is unavailable:', e);
                return;
            }
        }
        this.updateNavVisible();
    }

    /** Installs the Library button, selection chips and mobile-only listeners. */
    activate() {
        let controller = new AbortController();
        this.session = { controller: controller, observers: [], nodes: [], groups: [], buttons: new Map(), focusFrame: 0 };
        let info = document.getElementById('bottom_info_bar');
        let nav = document.getElementById('toptablist');
        let library = this.makeButton('mp-library-button', () => genTabLayout.openMobilePanel('bottom'));
        library.textContent = translate('Library');
        info.append(library);
        this.addSelectionGroup('current_presets_wrapper', 'current_preset_list_view', '#Presets-Tab', translate('Presets'));
        this.addSelectionGroup('current_loras_wrapper', 'current_lora_list_view', '#Loras-Tab', translate('LoRAs'));
        this.updateSelectionChips();
        document.body.classList.add('mp-bottom-nav');
        let signal = controller.signal;
        document.addEventListener('focusin', () => this.updateNavVisible(), { signal: signal });
        document.addEventListener('focusout', () => this.queueNavVisible(), { signal: signal });
        // Core's document listener treats #toptablist as top chrome and can start the library-sheet
        // gesture at the bottom edge (layout.js:507,1041-1064). Native scrolling and clicks still work.
        nav.addEventListener('touchstart', e => this.onNavTouchStart(e), { passive: true, signal: signal });
        info.addEventListener('keydown', e => this.onRemoveKey(e), { signal: signal });
        // Peek geometry changes on activation even with the nav temporarily hidden.
        this.updateNavVisible();
        genTabLayout.reapplyPositions();
    }

    /** Restores the stock markup and geometry without changing the user's open panel or active tab. */
    deactivate() {
        let session = this.session;
        this.session = null;
        session.controller.abort();
        cancelAnimationFrame(session.focusFrame);
        for (let observer of session.observers) {
            observer.disconnect();
        }
        for (let node of session.nodes) {
            node.remove();
        }
        for (let [button, attrs] of session.buttons) {
            this.restoreRemoveButton(button, attrs);
        }
        document.body.classList.remove('mp-bottom-nav', 'mp-nav-visible');
        genTabLayout.reapplyPositions();
    }

    /** Makes an extension-owned button that is removed on deactivation. */
    makeButton(className, action) {
        let button = document.createElement('button');
        button.type = 'button';
        button.className = className;
        button.addEventListener('click', action, { signal: this.session.controller.signal });
        this.session.nodes.push(button);
        return button;
    }

    /** True while text entry is focused; a select is not an IME field. */
    isTextEntryFocused() {
        let elem = document.activeElement;
        if (!elem) {
            return false;
        }
        if (elem.isContentEditable || elem.tagName == 'TEXTAREA') {
            return true;
        }
        if (elem.tagName != 'INPUT') {
            return false;
        }
        return !['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'file', 'color', 'image', 'hidden'].includes(elem.type);
    }

    /** Waits one frame on blur so focus can move directly into a different text field. */
    queueNavVisible() {
        let session = this.session;
        if (session && !session.focusFrame) {
            session.focusFrame = requestAnimationFrame(() => {
                session.focusFrame = 0;
                this.updateNavVisible();
            });
        }
    }

    /** One derived state drives placement, reservation and the Save footer offset. */
    updateNavVisible() {
        let classes = document.body.classList;
        let visible = !!this.session && classes.contains('small-window') && !classes.contains('mobile-panel-bottom-open')
            && !classes.contains('mobile-keyboard-open') && !this.isTextEntryFocused();
        if (classes.contains('mp-nav-visible') != visible) {
            classes.toggle('mp-nav-visible', visible);
            genTabLayout.reapplyPositions();
        }
    }

    /** Keeps nav touches out of core's document-level gesture handler while the nav is shown. */
    onNavTouchStart(e) {
        if (document.body.classList.contains('mp-nav-visible')) {
            e.stopPropagation();
        }
    }

    /** Watches a core wrapper's inline visibility and its rebuilt rows (presets.js:367-419; loras.js:105-257). */
    addSelectionGroup(wrapperId, listId, href, label) {
        let wrapper = document.getElementById(wrapperId);
        let list = document.getElementById(listId);
        let chip = this.makeButton('mp-peek-chip', () => this.openLibraryTab(href));
        chip.hidden = true;
        wrapper.after(chip);
        this.session.groups.push({ chip: chip, wrapper: wrapper, list: list, label: label });
        let observer = new MutationObserver(() => this.updateSelectionChips());
        this.session.observers.push(observer);
        observer.observe(wrapper, { attributes: true, attributeFilter: ['style'] });
        observer.observe(list, { childList: true });
    }

    /** Mirrors core's row counts and makes its click-only remove controls keyboard-accessible. */
    updateSelectionChips() {
        let session = this.session;
        for (let [button, attrs] of session.buttons) {
            if (!button.isConnected) {
                this.restoreRemoveButton(button, attrs);
                session.buttons.delete(button);
            }
        }
        for (let group of session.groups) {
            let rows = group.list.getElementsByClassName('preset-in-list');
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

    /** Gives the remove div its row name and button semantics (presets.js:383-390; loras.js:163-169). */
    markRemoveButton(row) {
        let button = row.querySelector('.preset-remove-button');
        if (!button || this.session.buttons.has(button)) {
            return;
        }
        let nameElem = row.querySelector('.lora-name');
        let name = nameElem ? nameElem.textContent : (row.firstChild?.nodeType == Node.TEXT_NODE ? row.firstChild.textContent : '');
        let attrs = { role: 'button', tabindex: '0', 'aria-label': `${translate('Remove')} ${name}`.trim() };
        let previous = {};
        for (let attr of Object.keys(attrs)) {
            previous[attr] = button.getAttribute(attr);
            button.setAttribute(attr, attrs[attr]);
        }
        this.session.buttons.set(button, previous);
    }

    /** Restores the original attributes, including whether or not they existed. */
    restoreRemoveButton(button, attrs) {
        for (let attr of Object.keys(attrs)) {
            if (attrs[attr] == null) {
                button.removeAttribute(attr);
            }
            else {
                button.setAttribute(attr, attrs[attr]);
            }
        }
    }

    /** Enter or Space activates an enhanced remove control just like a native button. */
    onRemoveKey(e) {
        if ((e.key == 'Enter' || e.key == ' ') && this.session.buttons.has(e.target)) {
            e.preventDefault();
            e.target.click();
        }
    }

    /** Selects core's tab link and opens the sheet (layout.js:1143-1154). */
    openLibraryTab(href) {
        let tab = document.querySelector(`#bottombartabcollection a[href="${href}"]`);
        if (tab) {
            tab.click();
        }
        if (genTabLayout.isSmallWindow && !document.body.classList.contains('mobile-panel-bottom-open')) {
            genTabLayout.openMobilePanel('bottom');
        }
    }
}

let mobilePassBottomNav = new MobilePassBottomNav();

/** Runs outside the theme lifecycle without throwing into core's session callbacks. */
function mobilePassBottomNavStart() {
    try {
        mobilePassBottomNav.start();
    }
    catch (e) {
        console.warn('Mobile Pass: could not start phone bottom navigation:', e);
    }
}

if (typeof swarmHasLoaded != 'undefined' && swarmHasLoaded) {
    mobilePassBottomNavStart();
}
else if (typeof sessionReadyCallbacks != 'undefined' && Array.isArray(sessionReadyCallbacks)) {
    sessionReadyCallbacks.push(mobilePassBottomNavStart);
}

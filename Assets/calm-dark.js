/**
 * Calm Dark theme behaviour for SwarmUI (MobilePass extension).
 * Only acts while the Calm Dark stylesheet is applied; with any other theme it removes what it added.
 * Adds classes, attributes, listeners and a few small elements to core markup; never replaces core markup.
 * Spec: design/tokens.md, "Extension JS (complete list)" J1-J6. Line cites refer to SwarmUI v0.9.8.4 (a62f90d).
 */
class CalmDarkTheme {

    constructor() {
        /** True while the Calm Dark stylesheet is applied. */
        this.active = false;
        /** localStorage key for the opt-in phone bottom navigation. */
        this.bottomNavKey = 'calm_dark_bottom_nav';
        /** localStorage key holding the bottomSectionBarPos applied by the first-run History height (J6). */
        this.historyDefaultKey = 'calm_dark_history_default_applied';
        /** First-run height of the History body on desktop, in px (tokens.md D13). */
        this.historyDefaultPx = 176;
        /** Start point of a possible release-to-select swipe (J2), or null. */
        this.swipeStart = null;
        /** Clicks on the stage are swallowed until this time, after a committed swipe. */
        this.suppressClickUntil = 0;
        /** Whether a refresh is already queued for the next animation frame. */
        this.refreshQueued = false;
        /** Elements this script created, removed again if the theme is switched off. */
        this.utilityRow = null;
        this.libraryButton = null;
        this.navToggle = null;
        /** Last seen height of core's top status bar, to re-run layout only when it changes. */
        this.lastStatusBarHeight = -1;
    }

    /** Returns true if the Calm Dark stylesheet is currently applied. */
    isThemeActive() {
        return getComputedStyle(document.documentElement).getPropertyValue('--cd-theme').trim() == 'calm-dark';
    }

    /** One-time setup of observers and listeners. Everything they do is gated on the theme being active. */
    init() {
        let headObserver = new MutationObserver((mutations) => {
            for (let mutation of mutations) {
                for (let node of mutation.addedNodes) {
                    if (node.tagName == 'LINK') {
                        node.addEventListener('load', () => this.sync());
                    }
                }
            }
            this.sync();
        });
        headObserver.observe(document.head, { childList: true });
        let queue = () => this.queueRefresh();
        new MutationObserver(queue).observe(getRequiredElementById('current_image'), { childList: true, subtree: true });
        new MutationObserver(queue).observe(getRequiredElementById('current_image_batch'), { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
        new MutationObserver(queue).observe(getRequiredElementById('num_jobs_span'), { childList: true, subtree: true, characterData: true });
        new MutationObserver(() => this.onStatusBarChange()).observe(getRequiredElementById('top_status_bar'), { childList: true, characterData: true, subtree: true, attributes: true });
        let stage = getRequiredElementById('current_image');
        stage.addEventListener('touchstart', (e) => this.onTouchStart(e), { passive: true });
        stage.addEventListener('touchend', (e) => this.onTouchEnd(e), { passive: true });
        stage.addEventListener('touchcancel', () => { this.swipeStart = null; }, { passive: true });
        stage.addEventListener('click', (e) => {
            if (Date.now() < this.suppressClickUntil) {
                e.preventDefault();
                e.stopPropagation();
            }
        }, true);
        window.addEventListener('resize', () => this.queueRefresh());
        this.wrapUserAdmin();
        this.sync();
    }

    /** Applies or removes everything for the current theme state. */
    sync() {
        let active = this.isThemeActive();
        let wasActive = this.active;
        this.active = active;
        let wantNav = active && localStorage.getItem(this.bottomNavKey) == 'true';
        let navChanged = document.body.classList.contains('cd-bottom-nav') != wantNav;
        document.body.classList.toggle('cd-bottom-nav', wantNav);
        this.decorateEdgeHints();
        this.ensureLibraryButton();
        this.ensureNavToggle();
        if (active) {
            this.applyHistoryDefault();
        }
        else if (wasActive) {
            this.revertHistoryDefault();
        }
        this.refresh();
        this.markUserAdminSelection();
        if (navChanged || active != wasActive) {
            genTabLayout.reapplyPositions();
        }
    }

    /** Coalesces refreshes from several observers into one per frame. */
    queueRefresh() {
        if (this.refreshQueued) {
            return;
        }
        this.refreshQueued = true;
        requestAnimationFrame(() => {
            this.refreshQueued = false;
            this.refresh();
        });
    }

    /** Updates the utility row (status label and pager) and the edge chip count. */
    refresh() {
        this.updateUtilityRow();
        this.updateEdgeHintCount();
    }

    /** J1: the one honest status string for the selected preview (tokens.md: Progress and status). */
    computeStatus() {
        let img = document.getElementById('current_image_img');
        let block = null;
        if (img && img.dataset.batch_id) {
            for (let candidate of getRequiredElementById('current_image_batch').getElementsByClassName('image-block')) {
                if (candidate.dataset.batch_id == img.dataset.batch_id) {
                    block = candidate;
                    break;
                }
            }
        }
        let overall = block ? block.querySelector('.image-preview-progress-overall') : null;
        let percent = overall && overall.style.width ? parseFloat(overall.style.width) : 0;
        if (percent > 0) {
            return `${translate('Workflow')} ${Math.round(percent)}%`;
        }
        if (num_models_loading > 0 && (overall || num_live_gens == 0)) {
            return translate('Loading model…');
        }
        if (num_backends_waiting > 0 && num_live_gens == 0) {
            return translate('Queued');
        }
        return '';
    }

    /** J2: the list core navigates with shiftToNextImagePreview (currentimagehandler.js:742-826). */
    getNavigableList() {
        let img = document.getElementById('current_image_img');
        if (!img) {
            return null;
        }
        if (img.dataset.batch_id == 'history') {
            if (!lastHistoryImageDiv || !lastHistoryImageDiv.parentElement) {
                return null;
            }
            let divs = [...lastHistoryImageDiv.parentElement.children].filter(div => div.classList.contains('image-block') || div.classList.contains('model-block'));
            return { index: divs.indexOf(lastHistoryImageDiv), total: divs.length };
        }
        let imgs = [...getRequiredElementById('current_image_batch').getElementsByClassName('image-block-img-inner')].filter(i => findParentOfClass(i, 'image-block-placeholder') == null);
        let srcOf = (elem) => elem.tagName == 'VIDEO' ? elem.querySelector('source').src : elem.src;
        let current = srcOf(img);
        return { index: imgs.findIndex(i => srcOf(i) == current), total: imgs.length };
    }

    /** Builds the utility row once; it is re-inserted whenever core rebuilds the extras wrapper. */
    buildUtilityRow() {
        let row = createDiv('cd_utility_row', 'cd-utility-row');
        row.innerHTML = `<span class="cd-status" aria-live="polite"></span><span class="cd-pager"><button type="button" class="cd-pager-button cd-pager-prev">&#x2039;</button><span class="cd-pager-count"></span><button type="button" class="cd-pager-button cd-pager-next">&#x203A;</button></span>`;
        let prev = row.querySelector('.cd-pager-prev');
        let next = row.querySelector('.cd-pager-next');
        prev.setAttribute('aria-label', translate('Previous image'));
        next.setAttribute('aria-label', translate('Next image'));
        prev.addEventListener('click', (e) => {
            e.stopPropagation();
            shiftToNextImagePreview(false);
        });
        next.addEventListener('click', (e) => {
            e.stopPropagation();
            shiftToNextImagePreview(true);
        });
        return row;
    }

    /** Places and fills the utility row: first thing below the pixels (or atop the side column). */
    updateUtilityRow() {
        let stage = getRequiredElementById('current_image');
        let extras = document.getElementById('current-image-extras-wrapper');
        if (!this.active || !extras || !stage.contains(extras)) {
            stage.removeAttribute('data-cd-status');
            if (this.utilityRow) {
                this.utilityRow.remove();
                if (!this.active) {
                    this.utilityRow = null;
                }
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
        stage.setAttribute('data-cd-status', status);
        let statusElem = this.utilityRow.querySelector('.cd-status');
        if (statusElem.textContent != status) {
            statusElem.textContent = status;
        }
        let pager = this.utilityRow.querySelector('.cd-pager');
        let list = genTabLayout.isSmallWindow ? this.getNavigableList() : null;
        let showPager = !!list && list.index >= 0 && list.total > 1;
        pager.hidden = !showPager;
        if (showPager) {
            let text = `${list.index + 1} / ${list.total}`;
            let count = this.utilityRow.querySelector('.cd-pager-count');
            if (count.textContent != text) {
                count.textContent = text;
            }
        }
        this.utilityRow.hidden = !showPager && !status;
    }

    /** True if a stage swipe may select another image right now (tokens.md: Phone swipe). */
    canSwipe() {
        let classes = document.body.classList;
        return this.active && genTabLayout.isSmallWindow && genTabLayout.areAllMobilePanelsShut() && !classes.contains('mobile-keyboard-open') && !classes.contains('modal-open');
    }

    /** Records a single-finger start in the centre two-thirds; the outer sixths belong to core (layout.js:501-506). */
    onTouchStart(e) {
        this.swipeStart = null;
        if (!this.canSwipe() || e.touches.length != 1) {
            return;
        }
        let touch = e.touches[0];
        let width = window.innerWidth;
        if (touch.clientX <= width / 6 || touch.clientX >= width * 5 / 6) {
            return;
        }
        if (e.target.closest && e.target.closest('button, a, input, textarea, select, .current-image-data')) {
            return;
        }
        this.swipeStart = { x: touch.clientX, y: touch.clientY };
    }

    /** Selects the next or previous image on release, if the swipe was long and horizontal enough. */
    onTouchEnd(e) {
        let start = this.swipeStart;
        this.swipeStart = null;
        if (!start || !this.canSwipe() || e.touches.length > 0 || e.changedTouches.length != 1) {
            return;
        }
        let touch = e.changedTouches[0];
        let dx = touch.clientX - start.x;
        let dy = touch.clientY - start.y;
        if (Math.abs(dx) < 48 || Math.abs(dx) < 1.5 * Math.abs(dy)) {
            return;
        }
        if (shiftToNextImagePreview(dx < 0)) {
            this.suppressClickUntil = Date.now() + 500;
        }
    }

    /** J3: button semantics and labels for core's edge hints (layout.js:589-596) and the prompt "+" (GenerateTab.cshtml:103). */
    decorateEdgeHints() {
        let left = document.getElementById('mobile_edge_hint_left');
        let right = document.getElementById('mobile_edge_hint_right');
        let plus = document.getElementById('alt_text_add_button');
        let targets = [[left, translate('Open parameters')], [right, translate('Open batch')], [plus, translate('Add to prompt')]];
        for (let [elem, label] of targets) {
            if (!elem) {
                continue;
            }
            if (!elem.dataset.cdKeys) {
                elem.dataset.cdKeys = 'true';
                elem.addEventListener('keydown', (e) => {
                    if (this.active && (e.key == 'Enter' || e.key == ' ')) {
                        e.preventDefault();
                        elem.click();
                    }
                });
            }
            if (this.active) {
                elem.setAttribute('role', 'button');
                elem.setAttribute('tabindex', '0');
                elem.setAttribute('aria-label', label);
            }
            else {
                elem.removeAttribute('role');
                elem.removeAttribute('tabindex');
                elem.removeAttribute('aria-label');
            }
        }
        if (left) {
            left.innerHTML = this.active ? `<span class="cd-chip-glyph" aria-hidden="true">&#x2039;</span><span>${escapeHtml(translate('Params'))}</span>` : '&#x2039;';
        }
        if (right) {
            right.innerHTML = this.active ? `<span class="cd-chip-label">${escapeHtml(translate('Batch'))}</span><span class="cd-chip-glyph" aria-hidden="true">&#x203A;</span>` : '&#x203A;';
        }
        this.updateEdgeHintCount();
    }

    /** Shows the batch size on the right edge chip. */
    updateEdgeHintCount() {
        let right = document.getElementById('mobile_edge_hint_right');
        let label = right ? right.querySelector('.cd-chip-label') : null;
        if (!label) {
            return;
        }
        let count = [...getRequiredElementById('current_image_batch').getElementsByClassName('image-block')].length;
        let text = count > 0 ? `${translate('Batch')} ${count}` : translate('Batch');
        if (label.textContent != text) {
            label.textContent = text;
        }
    }

    /** J5: one 44px "Library" button in the phone peek that opens core's real sheet. */
    ensureLibraryButton() {
        if (!this.active) {
            if (this.libraryButton) {
                this.libraryButton.remove();
                this.libraryButton = null;
            }
            return;
        }
        if (this.libraryButton) {
            return;
        }
        let button = document.createElement('button');
        button.type = 'button';
        button.className = 'cd-library-button';
        button.textContent = translate('Library');
        button.addEventListener('click', () => genTabLayout.openMobilePanel('bottom'));
        getRequiredElementById('bottom_info_bar').appendChild(button);
        this.libraryButton = button;
    }

    /** The opt-in bottom navigation toggle, next to core's Mobile/Desktop Layout selector (UserTab.cshtml:170-174). */
    ensureNavToggle() {
        if (!this.active) {
            if (this.navToggle) {
                this.navToggle.remove();
                this.navToggle = null;
            }
            return;
        }
        if (this.navToggle) {
            this.navToggle.querySelector('input').checked = localStorage.getItem(this.bottomNavKey) == 'true';
            return;
        }
        let selector = document.getElementById('mobile_desktop_layout_selector');
        if (!selector) {
            return;
        }
        let wrap = document.createElement('span');
        wrap.className = 'cd-nav-toggle';
        wrap.innerHTML = `<br><label><input type="checkbox" id="cd_bottom_nav_toggle" autocomplete="off"> <b></b></label><br><span class="cd-nav-toggle-hint"></span>`;
        wrap.querySelector('b').textContent = translate('Phone bottom navigation (Calm Dark)');
        wrap.querySelector('.cd-nav-toggle-hint').textContent = translate('Moves the main tabs to the bottom of the screen on phones. Saved on this device only.');
        let box = wrap.querySelector('input');
        box.checked = localStorage.getItem(this.bottomNavKey) == 'true';
        box.addEventListener('change', () => {
            localStorage.setItem(this.bottomNavKey, `${box.checked}`);
            this.sync();
        });
        selector.after(wrap);
        this.navToggle = wrap;
    }

    /** J6: on desktop first run only, give History a 176px body instead of the native 49vh (layout.js:804-827). */
    applyHistoryDefault() {
        if (genTabLayout.isSmallWindow || localStorage.getItem(this.historyDefaultKey) || genTabLayout.bottomSectionBarPos != -1 || genTabLayout.bottomShut) {
            return;
        }
        let info = getRequiredElementById('bottom_info_bar').offsetHeight;
        let tabs = getRequiredElementById('bottombartabcollection').offsetHeight;
        // Core sizes the bottom bar as (bottomSectionBarPos - 45px).
        genTabLayout.bottomSectionBarPos = this.historyDefaultPx + info + tabs + 45;
        localStorage.setItem(this.historyDefaultKey, `${genTabLayout.bottomSectionBarPos}`);
        genTabLayout.reapplyPositions();
    }

    /** Switching away from Calm Dark hands back core's native History height, unless the user has dragged it since. */
    revertHistoryDefault() {
        let applied = parseInt(localStorage.getItem(this.historyDefaultKey) || '0');
        if (applied > 0 && genTabLayout.bottomSectionBarPos == applied) {
            genTabLayout.bottomSectionBarPos = -1;
            genTabLayout.reapplyPositions();
        }
    }

    /** Re-runs core's layout when the in-flow phone status bar changes height. */
    onStatusBarChange() {
        if (!this.active || !genTabLayout.isSmallWindow) {
            return;
        }
        let height = getRequiredElementById('top_status_bar').offsetHeight;
        if (height != this.lastStatusBarHeight) {
            this.lastStatusBarHeight = height;
            genTabLayout.reapplyPositions();
        }
    }

    /** J4: wraps clickUser/clickRole (servertab.js:166,281) so the shown row gets a selected marker. */
    wrapUserAdmin() {
        if (typeof userAdminManager == 'undefined' || !userAdminManager) {
            return;
        }
        let manager = userAdminManager;
        let clickUser = manager.clickUser;
        let clickRole = manager.clickRole;
        manager.clickUser = (...args) => {
            let result = clickUser.apply(manager, args);
            this.markUserAdminSelection();
            return result;
        };
        manager.clickRole = (...args) => {
            let result = clickRole.apply(manager, args);
            this.markUserAdminSelection();
            return result;
        };
        let lists = ['manage_users_leftbox_content_userlist', 'manage_users_leftbox_content_rolelist'];
        for (let id of lists) {
            let list = document.getElementById(id);
            if (list) {
                new MutationObserver(() => this.markUserAdminSelection()).observe(list, { childList: true });
            }
        }
    }

    /** Toggles .cd-selected on the user or role row currently shown in the detail pane. */
    markUserAdminSelection() {
        if (typeof userAdminManager == 'undefined' || !userAdminManager) {
            return;
        }
        let user = this.active ? userAdminManager.displayedUser : null;
        let role = this.active ? userAdminManager.displayedRole : null;
        for (let row of document.querySelectorAll('#manage_users_leftbox_content_userlist .admin-user-manage-name')) {
            row.classList.toggle('cd-selected', user != null && row.textContent == user);
        }
        for (let row of document.querySelectorAll('#manage_users_leftbox_content_rolelist .admin-user-manage-name')) {
            let onclick = row.getAttribute('onclick') || '';
            row.classList.toggle('cd-selected', role != null && onclick.includes(`clickRole('${escapeHtml(role)}')`));
        }
    }
}

let calmDarkTheme = new CalmDarkTheme();

if (typeof swarmHasLoaded != 'undefined' && swarmHasLoaded) {
    calmDarkTheme.init();
}
else {
    sessionReadyCallbacks.push(() => calmDarkTheme.init());
}

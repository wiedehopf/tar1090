/* Optional presentation layer. No changes to receiver, map, or aircraft logic. */
function modernInterfacePreference(saved, requested) {
    if (requested === 'classic' || requested === 'modern') return requested;
    return saved === 'modern' ? 'modern' : 'classic';
}

(() => {
    'use strict';
    const key = 'tar1090.interface';
    const paths = {
        menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
        plane: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
        home: '<path d="m3 10 9-7 9 7v10H3Z"/><path d="M9 20v-7h6v7"/>',
        shield: '<path d="M12 3 4 6v6c0 5 8 9 8 9s8-4 8-9V6Z"/><path d="m8 12 3 3 5-6"/>',
        tracks: '<path d="M4 5h10a4 4 0 0 1 0 8H9a3 3 0 0 0 0 6h11"/><circle cx="4" cy="5" r="2"/>',
        label: '<path d="M3 3h8l10 10-8 8L3 11Z"/><circle cx="7.5" cy="7.5" r="1"/>',
        text: '<path d="M4 5h16M12 5v15M8 20h8M4 10V5M20 10V5"/>',
        route: '<circle cx="5" cy="5" r="2"/><circle cx="19" cy="19" r="2"/><path d="M5 7v8a4 4 0 0 0 4 4h8M12 5h7v7"/>',
        eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
        multi: '<rect x="3" y="3" width="12" height="12" rx="2"/><path d="M9 19v2h12V9h-2"/>',
        clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
        target: '<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/><circle cx="12" cy="12" r="1"/>',
        shuffle: '<path d="m17 3 4 4-4 4M3 17l5-5M3 7h4l10 10h4M14 7h7M17 13l4 4-4 4"/>',
        follow: '<circle cx="12" cy="12" r="4"/><path d="M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5"/>',
        sliders: '<path d="M4 6h6M14 6h6M4 18h10M18 18h2M4 12h1M9 12h11"/><circle cx="12" cy="6" r="2"/><circle cx="7" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
        chevron: '<path d="m9 5 7 7-7 7"/>',
        close: '<path d="m6 6 12 12M6 18 18 6"/>',
        sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1 1M18 18l1 1M5 19l1-1M18 6l1-1"/>',
        chart: '<path d="M3 3v18h18M6 16l5-6 4 3 6-8"/>',
        layers: '<path d="m12 3 10 6-10 6L2 9ZM2 13l10 6 10-6M2 17l10 6 10-6"/>',
    };
    const svg = name => `<svg class="modern-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[name]}</svg>`;
    const root = document.documentElement;
    let saved = null;
    try { saved = localStorage.getItem(key); } catch (_) { /* Private browsing. */ }
    const requested = new URLSearchParams(location.search).get('interface');
    let mode = modernInterfacePreference(saved, requested);

    const appearanceSwitch = document.createElement('div');
    appearanceSwitch.className = 'interface-switch';
    appearanceSwitch.setAttribute('role', 'group');
    appearanceSwitch.setAttribute('aria-label', 'Interface appearance');
    appearanceSwitch.innerHTML = '<button type="button" data-interface="classic" aria-pressed="false">Classic</button><button type="button" data-interface="modern" aria-pressed="false">Modern</button>';
    const listButton = document.createElement('button');
    listButton.type = 'button';
    listButton.id = 'interface-list-button';
    listButton.title = 'Toggle aircraft list';
    listButton.setAttribute('aria-label', 'Toggle aircraft list');
    listButton.setAttribute('aria-pressed', 'false');
    listButton.disabled = true;
    listButton.innerHTML = svg('multi');
    document.body.append(listButton);
    function toggleList() {
        if (!loadFinished) return;
        const open = root.classList.toggle('modern-list-open');
        // CSS visibility alone leaves the native table builder disabled on mobile.
        toggles.sidebar_visible.toggle(open);
        listButton.setAttribute('aria-pressed', String(open));
        if (open) refreshFilter();
        requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    }
    listButton.addEventListener('click', toggleList);
    document.getElementById('toggle_sidebar_button').addEventListener('click', event => {
        if (mode === 'modern' && matchMedia('(max-width:760px)').matches) {
            event.stopImmediatePropagation();
            toggleList();
        }
    }, true);
    const switches = [...appearanceSwitch.querySelectorAll('[data-interface]')];
    function apply(next, remember) {
        mode = next;
        root.classList.toggle('modern-interface', next === 'modern');
        root.dataset.interface = next;
        comparison.hidden = next !== 'modern';
        themeSection.hidden = next !== 'modern';
        setModernAircraftIcons(next === 'modern');
        if (loadFinished) remakeTrails();
        if (next === 'modern' && loadFinished && !mapIsVisible && matchMedia('(max-width:760px)').matches) showMap();
        switches.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.interface === next)));
        if (remember) {
            try { localStorage.setItem(key, next); } catch (_) { /* Still usable without storage. */ }
            // A one-time review link must not override the user's next choice on reload.
            const url = new URL(location.href);
            url.searchParams.delete('interface');
            history.replaceState(null, '', url);
        }
        requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    }
    switches.forEach(button => button.addEventListener('click', () => apply(button.dataset.interface, true)));
    const controls = {
        U: ['shield', 'Military aircraft'], H: ['home', 'Reset map'], T: ['tracks', 'All tracks'],
        RP: ['clock', 'Replay'], L: ['label', 'Aircraft labels'], O: ['text', 'Extended labels'],
        K: ['route', 'Track labels'], B: ['sun', 'Map brightness'], V: ['eye', 'Aircraft in view'],
        M: ['multi', 'Multiple selection'], P: ['clock', 'Persistence'], I: ['target', 'Isolate aircraft'],
        R: ['shuffle', 'Follow random aircraft'], F: ['follow', 'Follow aircraft'],
        settingsCog: ['menu', 'Display settings'], toggle_sidebar_button: ['chevron', 'Toggle sidebar'],
        expand_sidebar_button: ['chevron', 'Expand sidebar'], shrink_sidebar_button: ['chevron', 'Show map'],
        settings_close: ['close', 'Close settings'], infoblock_close: ['close', 'Close aircraft details'],
        altitude_chart_button: ['chart', 'Altitude legend'],
    };
    for (const [id, [icon, label]] of Object.entries(controls)) {
        const element = document.getElementById(id);
        if (!element) continue;
        element.insertAdjacentHTML('beforeend', svg(icon));
        element.setAttribute('aria-label', label);
        if (!element.title) element.title = label;
        if (element.tagName !== 'BUTTON') {
            element.setAttribute('role', 'button');
            element.tabIndex = 0;
            element.addEventListener('keydown', event => {
                if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault(); event.stopPropagation(); element.click();
                }
            });
        }
    }
    // Follow native sidebar actions, including keyboard shortcuts and restored state.
    const mapContainer = document.getElementById('map_container');
    const sidebarToggle = document.getElementById('toggle_sidebar_button');
    const returnToMap = document.getElementById('shrink_sidebar_button');
    returnToMap.insertAdjacentHTML('beforeend', '<span class="modern-map-label">Show map</span>');
    function syncSidebarControls() {
        root.dataset.mapVisible = String(mapContainer.style.display !== 'none');
        const collapsed = sidebarToggle.classList.contains('show_sidebar');
        if (mode === 'modern' && loadFinished && matchMedia('(max-width:760px)').matches) {
            root.classList.toggle('modern-list-open', !collapsed);
            listButton.setAttribute('aria-pressed', String(!collapsed));
        }
        sidebarToggle.setAttribute('aria-label', collapsed ? 'Show aircraft sidebar' : 'Hide aircraft sidebar');
        sidebarToggle.title = collapsed ? 'Show aircraft sidebar' : 'Hide aircraft sidebar';
        sidebarToggle.setAttribute('aria-expanded', String(!collapsed));
    }
    const sidebarObserver = new MutationObserver(syncSidebarControls);
    sidebarObserver.observe(mapContainer, {attributes:true, attributeFilter:['style']});
    sidebarObserver.observe(sidebarToggle, {attributes:true, attributeFilter:['class']});
    syncSidebarControls();
    // OpenLayers creates its controls asynchronously. Decorate once, then stop observing.
    function decorateLayers() {
        const button = document.querySelector('.layer-switcher > button');
        if (!button) return false;
        button.insertAdjacentHTML('beforeend', svg('layers'));
        return true;
    }
    if (!decorateLayers()) {
        const observer = new MutationObserver(() => { if (decorateLayers()) observer.disconnect(); });
        observer.observe(document.getElementById('map_canvas'), { childList:true, subtree:true });
    }
    // The upstream details use floats sized for a smaller font. Give each field
    // a real label/value row; leave the same DOM content available to Classic.
    for (const value of document.querySelectorAll('#infoblock-container .infoData')) {
        const row = value.parentElement;
        const label = row.querySelector(':scope > .infoHeading');
        if (!label) continue;
        row.classList.add('modern-detail-row');
        for (const node of [...row.childNodes]) {
            if (node.nodeType === Node.TEXT_NODE && node.textContent.trim() === ':') label.append(node);
        }
    }
    // Reuse the same toggle inside settings, without requiring a second app or map.
    const settings = document.createElement('div');
    settings.className = 'appearance-setting';
    settings.innerHTML = '<strong>Interface appearance</strong><p>Choose your interface. Your choice is remembered in this browser.</p>';
    settings.append(appearanceSwitch);
    document.getElementById('settings_infoblock').prepend(settings);

    const themeSection = document.createElement('section');
    themeSection.id = 'interface-theme';
    themeSection.setAttribute('aria-label', 'Interface theme');
    themeSection.innerHTML = '<h2 class="basemap-caption">Theme</h2><div class="theme-options" role="group" aria-label="Interface theme"><button type="button" data-theme-choice="light" aria-pressed="false" disabled>Light</button><button type="button" data-theme-choice="dark" aria-pressed="false" disabled>Dark</button></div><p class="theme-description">Panels and aircraft table. Basemap is separate.</p>';
    settings.append(themeSection);
    function syncTheme(state) {
        const theme = state ? 'dark' : 'light';
        root.dataset.theme = theme;
        themeSection.querySelectorAll('[data-theme-choice]').forEach(button => {
            button.disabled = false;
            button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
        });
    }
    themeSection.addEventListener('click', event => {
        const button = event.target.closest('[data-theme-choice]');
        if (!button || !toggles.darkMode || !loadFinished) return;
        toggles.darkMode.toggle(button.dataset.themeChoice === 'dark');
    });

    const comparison = document.createElement('section');
    comparison.id = 'basemap-comparison';
    comparison.setAttribute('aria-label', 'Map appearance');
    comparison.innerHTML = '<h2 class="basemap-caption">Map appearance</h2><div class="basemap-options" role="group" aria-label="Basemap"><button type="button" data-basemap="osm" aria-pressed="false" disabled>Standard</button><button type="button" data-basemap="OpenFreeMapPositron" aria-pressed="false" disabled>Positron</button><button type="button" data-basemap="OpenFreeMapDark" aria-pressed="false" disabled>Dark</button></div><label class="map-dim-option"><input id="menu-map-dim" type="checkbox" disabled> Dim map</label><p id="basemap-status" aria-live="polite">Loading map controls…</p>';
    settings.append(comparison);
    const dimInput = comparison.querySelector('#menu-map-dim');
    function syncMapButtons() {
        if (!layers_group || !loadFinished) return;
        comparison.querySelectorAll('[data-basemap]').forEach(item => {
            item.disabled = false;
            item.setAttribute('aria-pressed', String(item.dataset.basemap === MapType_tar1090));
        });
        dimInput.disabled = false;
        dimInput.checked = toggles.MapDim.state;
        const selected = comparison.querySelector('[aria-pressed="true"]');
        document.getElementById('basemap-status').textContent = selected
            ? `${selected.textContent} selected` : 'Custom basemap selected in Layers';
    }
    // Connect when the native asynchronous map is ready, even after a slow startup.
    let comparisonConnected = false;
    function connectComparison() {
        if (comparisonConnected) { syncMapButtons(); return; }
        if (!layers_group || !loadFinished) return;
        comparisonConnected = true;
        listButton.disabled = false;
        syncMapButtons();
        // Use the native saved preference and table palettes as the single theme source.
        const nativeDarkMode = toggles.darkMode;
        const originalSetState = nativeDarkMode.setState;
        nativeDarkMode.setState = function(state) {
            const result = originalSetState.call(this, state);
            if (result !== false) syncTheme(state);
            return result;
        };
        document.getElementById('darkMode_cb').parentElement.classList.add('legacy-darkmode-option');
        syncTheme(nativeDarkMode.state);
        ol.control.LayerSwitcher.forEachRecursive(layers_group, layer => {
            if (layer.get('type') === 'base') layer.on('change:visible', () => {
                if (layer.getVisible()) syncMapButtons();
            });
        });
    }
    document.addEventListener('tar1090:ready', connectComparison, {once:true});
    connectComparison();
    document.getElementById('settingsCog').addEventListener('click', connectComparison);
    dimInput.addEventListener('change', () => {
        if (loadFinished && toggles.MapDim.state !== dimInput.checked) toggles.MapDim.toggle();
        syncMapButtons();
    });
    comparison.addEventListener('click', event => {
        const button = event.target.closest('[data-basemap]');
        if (!button) return;
        const status = document.getElementById('basemap-status');
        if (!layers_group || !loadFinished) {
            status.textContent = 'Map is starting. Please try again in a moment.';
            return;
        }
        const name = button.dataset.basemap;
        const bases = [];
        ol.control.LayerSwitcher.forEachRecursive(layers_group, layer => {
            if (layer.get('type') === 'base') bases.push(layer);
        });
        const selected = bases.find(layer => layer.get('name') === name);
        if (!selected) { status.textContent = 'This map style is unavailable.'; return; }
        // Native visibility listeners load the style and keep the layer menu in sync.
        bases.forEach(layer => { if (layer !== selected) layer.setVisible(false); });
        selected.setVisible(true);
        syncMapButtons();
    });
    apply(mode, false);
})();

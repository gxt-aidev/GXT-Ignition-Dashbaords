(() => {
  'use strict';

  const ASSET_ROOT = 'assets/';
  const registry = [
    { key: 'scr', tag: 'SCR-101', name: 'Mechanical bar screen', file: 'scr-101-mechanical-bar-screen.svg', area: 'Inlet works' },
    { key: 'eq', tag: 'EQ-101 / MIX-101', name: 'Equalization basin and mixer', file: 'eq-101-mix-101-equalization-mixer.svg', area: 'Flow equalization' },
    { key: 'aer', tag: 'AER-101', name: 'Fine-bubble aeration basin', file: 'aer-101-aeration-basin.svg', area: 'Biological treatment' },
    { key: 'blw', tag: 'BLW-101', name: 'Roots blower package', file: 'blw-101-roots-blower.svg', area: 'Aeration air supply' },
    { key: 'clr', tag: 'CLR-101', name: 'Secondary clarifier', file: 'clr-101-secondary-clarifier.svg', area: 'Solids separation' },
    { key: 'mmf', tag: 'MMF-101', name: 'Multimedia pressure filter', file: 'mmf-101-multimedia-pressure-filter.svg', area: 'Tertiary filtration' },
    { key: 'dos', tag: 'DOS-101', name: 'Hypochlorite dosing skid', file: 'dos-101-hypochlorite-dosing-skid.svg', area: 'Disinfection dosing' },
    { key: 'cl', tag: 'CL-101', name: 'Baffled contact tank', file: 'cl-101-baffled-contact-tank.svg', area: 'Contact disinfection' },
    { key: 'twt', tag: 'TWT-101', name: 'Treated-water storage tank', file: 'twt-101-treated-water-storage-tank.svg', area: 'Treated storage' },
    { key: 'ras', tag: 'RAS-101', name: 'Return-sludge pump', file: 'ras-101-nonclog-sludge-pump.svg', area: 'Sludge recycle' },
    { key: 'was', tag: 'WAS-101', name: 'Waste-sludge pump', file: 'was-101-progressive-cavity-sludge-pump.svg', area: 'Sludge wasting' }
  ];
  const byKey = Object.fromEntries(registry.map(item => [item.key, item]));
  const requested = Object.fromEntries(registry.map(item => [item.key, { state: 'on', acknowledged: false, lastEffective: null }]));
  const assetCache = new Map();
  let instanceCounter = 0;
  let latestEffective = Object.create(null);

  const pageAssets = {
    overview: registry.map(item => item.key),
    tanks: ['eq', 'twt', 'ras'],
    biological: ['aer', 'blw', 'clr'],
    filtration: ['mmf', 'dos', 'cl'],
    sludge: ['clr', 'ras', 'was']
  };

  const navIcons = {
    overview: 'overview.svg',
    tanks: 'tanks-pumps.svg',
    biological: 'biological-treatment.svg',
    filtration: 'filtration-disinfection.svg',
    sludge: 'sludge-management.svg',
    quality: 'water-quality.svg',
    trends: 'trends.svg',
    alarms: 'alarms-events.svg',
    energy: 'energy-maintenance.svg'
  };

  const model = () => window.stpModel || {};
  const text = (value, digits = 1) => Number(value || 0).toFixed(digits);
  const currentTheme = () => document.body.classList.contains('dark') ? 'dark' : 'light';
  const stateLabel = state => ({ on: 'RUNNING', off: 'STOPPED', warning: 'WARNING', error: 'FAILURE' }[state] || state.toUpperCase());
  const stateSentence = state => ({
    on: 'returned to normal operation',
    off: 'stopped by the operator',
    warning: 'entered a warning condition',
    error: 'ALARM / FAILURE entered a simulated failed state'
  }[state]);

  function appendEvent(message) {
    const m = model();
    if (!Array.isArray(m.events)) m.events = [];
    m.events.unshift(`${new Date().toLocaleTimeString()} — ${message}`);
    if (m.events.length > 80) m.events.length = 80;
  }

  function processState(item) {
    const m = model();
    const manual = requested[item.key].state;
    if (manual !== 'on') return { state: manual, reason: `Operator selected ${stateLabel(manual).toLowerCase()}` };
    if (item.key === 'blw' && m.blowerFault) return { state: 'error', reason: 'Blower trip signal active' };
    if (item.key === 'aer' && (m.blowerFault || Number(m.do) < 1.35)) return { state: 'warning', reason: 'Aeration air or dissolved oxygen is low' };
    if (item.key === 'eq' && (Number(m.eq) > 90 || Number(m.eq) < 18)) return { state: 'warning', reason: 'Equalization level is outside the preferred band' };
    if (item.key === 'clr' && Number(m.turb) > 4.5) return { state: 'warning', reason: 'Clarifier carryover indication is elevated' };
    if (item.key === 'mmf' && Number(m.filterDp) > .67) return { state: 'warning', reason: 'Filter differential pressure is high' };
    if ((item.key === 'dos' || item.key === 'cl') && Number(m.chlorine) < .38) return { state: 'warning', reason: 'Disinfectant residual is below the demo band' };
    if (item.key === 'twt' && (Number(m.storage) > 92 || Number(m.storage) < 16)) return { state: 'warning', reason: 'Storage level is close to an operating limit' };
    if (item.key === 'was' && window.stpScenario === 'sludge') return { state: 'warning', reason: 'High-sludge scenario increases pump torque' };
    return { state: 'on', reason: 'Equipment available' };
  }

  function equipmentValue(item) {
    const m = model();
    const effective = latestEffective[item.key]?.state || 'on';
    switch (item.key) {
      case 'scr': return `${text(m.inflow)} m³/h inlet flow`;
      case 'eq': return `${text(m.eq)}% basin level`;
      case 'aer': return `${text(m.do, 2)} mg/L dissolved oxygen`;
      case 'blw': return effective === 'on' ? `${text(m.airflow ?? (540 + Number(m.inflow || 0) * 1.6), 0)} Nm³/h airflow` : 'Airflow unavailable';
      case 'clr': return `${text(m.sludgeBlanket ?? (.55 + Number(m.ras || 0) / 55), 2)} m sludge blanket`;
      case 'mmf': return `${text(m.filterDp, 2)} bar differential pressure`;
      case 'dos': return `${text(m.chlorine, 2)} mg/L residual`;
      case 'cl': return `${text(m.chlorine, 2)} mg/L outlet residual`;
      case 'twt': return `${text(m.storage)}% storage level`;
      case 'ras': return `${text(m.ras)} m³/h return flow`;
      case 'was': return `${text(m.was ?? (Number(m.ras || 0) * .12), 2)} m³/h waste flow`;
      default: return 'Process value';
    }
  }

  function setRequestedState(key, state, source = 'operator') {
    if (!requested[key] || !['on', 'off', 'warning', 'error'].includes(state)) return;
    const previous = requested[key].state;
    requested[key].state = state;
    requested[key].acknowledged = false;
    if (previous !== state) appendEvent(`${byKey[key].tag} ${stateSentence(state)}`);

    const m = model();
    if (key === 'blw') {
      const needsLegacyFault = state === 'error' || state === 'off';
      const faultButton = document.getElementById('fault');
      if (faultButton && Boolean(m.blowerFault) !== needsLegacyFault && source !== 'legacy') faultButton.click();
    }
    renderAll();
  }

  function clearEquipmentStates(source = 'operator') {
    registry.forEach(item => {
      requested[item.key].state = 'on';
      requested[item.key].acknowledged = false;
      requested[item.key].lastEffective = null;
    });
    const m = model();
    const faultButton = document.getElementById('fault');
    if (m.blowerFault && faultButton && source !== 'legacy') faultButton.click();
    appendEvent('All manually injected equipment conditions cleared');
    renderAll();
  }

  function applyProcessDependencies() {
    const m = model();
    if (!m || typeof m !== 'object') return;
    const stateOf = key => latestEffective[key]?.state || 'on';
    if (['off', 'error'].includes(stateOf('scr')) && Number.isFinite(m.inflow)) m.inflow = Math.min(m.inflow, 24);
    if (['off', 'error'].includes(stateOf('mmf')) && Number.isFinite(m.turb)) m.turb = Math.max(m.turb, 4.8);
    if (['off', 'error'].includes(stateOf('dos')) && Number.isFinite(m.chlorine)) m.chlorine = Math.min(m.chlorine, .28);
    if (['off', 'error'].includes(stateOf('ras')) && Number.isFinite(m.ras)) m.ras = Math.min(m.ras, 2.4);
  }

  function namespaceSvg(root, prefix) {
    const idMap = new Map();
    root.querySelectorAll('[id]').forEach(node => {
      const original = node.id;
      node.dataset.gxHook = original;
      const replacement = `${prefix}-${original}`;
      idMap.set(original, replacement);
      node.id = replacement;
    });
    root.querySelectorAll('*').forEach(node => {
      for (const attribute of [...node.attributes]) {
        let value = attribute.value;
        idMap.forEach((replacement, original) => {
          value = value.replaceAll(`url(#${original})`, `url(#${replacement})`);
          if (attribute.name === 'aria-labelledby' || attribute.name === 'aria-describedby') {
            value = value.split(/\s+/).map(token => token === original ? replacement : token).join(' ');
          }
          if ((attribute.name === 'href' || attribute.name === 'xlink:href') && value === `#${original}`) value = `#${replacement}`;
        });
        if (value !== attribute.value) node.setAttribute(attribute.name, value);
      }
    });
  }

  async function assetText(file) {
    if (!assetCache.has(file)) {
      assetCache.set(file, fetch(`${ASSET_ROOT}${file}`).then(response => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      }));
    }
    return assetCache.get(file);
  }

  async function loadCardAsset(host, item) {
    try {
      host.innerHTML = await assetText(item.file);
      const root = host.querySelector('svg');
      if (!root) throw new Error('SVG root missing');
      namespaceSvg(root, `gx${++instanceCounter}`);
      root.dataset.equipmentKey = item.key;
      root.dataset.theme = currentTheme();
      updateSingleSvg(root, item);
    } catch (error) {
      host.innerHTML = `<div class="gx-asset-error">Unable to load ${item.tag}: ${String(error.message || error)}</div>`;
    }
  }

  function createCard(item) {
    const article = document.createElement('article');
    article.className = 'gx-equipment-card';
    article.dataset.equipmentKey = item.key;
    article.dataset.state = 'on';
    article.innerHTML = `
      <div class="gx-equipment-head">
        <div><div class="gx-equipment-id">${item.tag}</div><div class="gx-equipment-name">${item.name}</div></div>
        <span class="gx-state-chip">RUNNING</span>
      </div>
      <div class="gx-equipment-stage"><span class="gx-asset-loading">Loading engineering SVG…</span></div>
      <div class="gx-equipment-foot">
        <div class="gx-live-value"><span>${item.area}</span><strong data-equipment-value>—</strong></div>
        <div class="gx-state-controls" aria-label="${item.tag} simulated state controls">
          <button class="gx-state-btn is-selected" type="button" data-equipment-key="${item.key}" data-set-state="on">RUN</button>
          <button class="gx-state-btn" type="button" data-equipment-key="${item.key}" data-set-state="off">STOP</button>
          <button class="gx-state-btn" type="button" data-equipment-key="${item.key}" data-set-state="warning">WARN</button>
          <button class="gx-state-btn" type="button" data-equipment-key="${item.key}" data-set-state="error">FAIL</button>
        </div>
      </div>`;
    loadCardAsset(article.querySelector('.gx-equipment-stage'), item);
    return article;
  }

  function mountEquipmentSections() {
    Object.entries(pageAssets).forEach(([pageName, keys]) => {
      const page = document.getElementById(`page-${pageName}`);
      if (!page || page.querySelector(':scope > .gx-equipment-section')) return;
      const section = document.createElement('section');
      section.className = `gx-equipment-section${pageName === 'overview' ? ' gx-overview' : ''}`;
      const title = pageName === 'overview' ? 'Plant equipment state console' : 'Installed process equipment';
      const description = pageName === 'overview'
        ? 'Every asset uses its authentic operating animation and shares one alarm-aware state model.'
        : 'Use the controls to demonstrate running, stopped, warning, and failure behavior.';
      section.innerHTML = `<div class="gx-equipment-heading"><div><h3>${title}</h3><p>${description}</p></div><span class="gx-equipment-summary">SVG STATE MODEL · ALARM LINKED</span></div>`;
      const grid = document.createElement('div');
      grid.className = 'gx-equipment-grid';
      keys.forEach(key => grid.append(createCard(byKey[key])));
      section.append(grid);
      const anchor = pageName === 'overview' ? page.querySelector('.kpis') : page.querySelector('.page-heading');
      if (anchor) anchor.insertAdjacentElement('afterend', section); else page.prepend(section);
    });
  }

  async function installNavigationIcons() {
    await Promise.all([...document.querySelectorAll('.nav-btn[data-page]')].map(async button => {
      const icon = button.querySelector('.nav-icon');
      const file = navIcons[button.dataset.page];
      if (!icon || !file) return;
      try {
        icon.innerHTML = await assetText(`nav-icons/${file}`);
        const svg = icon.querySelector('svg');
        if (svg) svg.setAttribute('aria-hidden', 'true');
      } catch { /* Keep the existing text fallback. */ }
    }));
  }

  function installHeader() {
    const header = document.querySelector('body > header');
    const logo = header?.querySelector('img[alt*="GlobalXperts"]');
    if (!header || !logo || header.querySelector('.gx-header-actions')) return;
    const eyebrow = header.querySelector('.eyebrow');
    if (eyebrow) eyebrow.textContent = 'GLOBALXPERTS / PROCESS SUPERVISION';
    logo.src = 'globalxperts-logo.png';
    logo.removeAttribute('width');
    logo.removeAttribute('height');
    const actions = document.createElement('div');
    actions.className = 'gx-header-actions';
    actions.innerHTML = `<span class="gx-top-chip"><i class="gx-live-dot"></i> PLC: simulated</span><button type="button" class="gx-top-btn gx-alarm-button is-clear" id="gxHeaderAlarm"><strong>0</strong> active alarms</button>`;
    const pause = document.getElementById('pause');
    const theme = document.getElementById('theme');
    if (pause) { pause.classList.add('gx-top-btn'); actions.append(pause); }
    if (theme) { theme.classList.add('gx-top-btn'); actions.append(theme); }
    actions.append(logo);
    header.append(actions);
    document.getElementById('gxHeaderAlarm')?.addEventListener('click', () => document.querySelector('.nav-btn[data-page="alarms"]')?.click());
  }

  function hook(root, id) { return root.querySelector(`[data-gx-hook="${id}"]`); }

  function updateSingleSvg(root, item) {
    const m = model();
    const status = latestEffective[item.key] || processState(item);
    root.dataset.state = status.state;
    root.dataset.theme = currentTheme();
    const setText = (id, value) => { const node = hook(root, id); if (node) node.textContent = value; };

    if (item.key === 'eq') {
      const level = Math.max(5, Math.min(96, Number(m.eq || 0)));
      setText('levelLabel', `${text(level)}%`);
      const liquid = hook(root, 'eqLiquid');
      const surface = hook(root, 'eqSurface');
      const height = 176 * level / 100;
      const y = 299 - height;
      if (liquid) { liquid.setAttribute('y', y.toFixed(1)); liquid.setAttribute('height', height.toFixed(1)); }
      if (surface) surface.setAttribute('d', `M79 ${y.toFixed(1)}H521`);
    }
    if (item.key === 'aer') {
      setText('doLabel', `${text(m.do, 2)} mg/L`);
      setText('airflowLabel', status.state === 'on' ? `${text(540 + Number(m.inflow || 0) * 1.6, 0)} Nm³/h` : '0 Nm³/h');
    }
    if (item.key === 'blw') setText('pressureLabel', status.state === 'on' ? `${text(.52 + Number(m.inflow || 0) / 1000, 2)} bar` : '0.00 bar');
    if (item.key === 'clr') {
      setText('blanketLabel', `${text(.55 + Number(m.ras || 0) / 55, 2)} m`);
      setText('turbidityLabel', `${text(m.turb, 2)} NTU`);
    }
    if (item.key === 'mmf') setText('dpLabel', `${text(m.filterDp, 2)} bar`);
    if (item.key === 'dos') {
      setText('tankLevelLabel', `${text(64 - Math.sin(Number(m.t || 0) / 70) * 8, 0)}%`);
      setText('doseLabel', `${text(2.1 + Number(m.inflow || 0) / 125, 1)} mg/L`);
    }
    if (item.key === 'cl') {
      setText('ctLabel', `${text(34 - Number(m.outflow || 0) / 13, 0)} min`);
      setText('residualLabel', `${text(m.chlorine, 2)} mg/L`);
    }
    if (item.key === 'twt') {
      const level = Math.max(4, Math.min(97, Number(m.storage || 0)));
      setText('levelLabel', `${text(level)}%`);
      const liquid = hook(root, 'tankLiquid');
      const surface = hook(root, 'tankSurface');
      const height = 200 * level / 100;
      const y = 316 - height;
      if (liquid) { liquid.setAttribute('y', y.toFixed(1)); liquid.setAttribute('height', height.toFixed(1)); }
      if (surface) surface.setAttribute('d', `M184 ${y.toFixed(1)}H416`);
    }
    if (item.key === 'ras') {
      setText('flowLabel', `${text(m.ras)} m³/h`);
      setText('vibrationLabel', status.state === 'warning' ? '5.8 mm/s' : status.state === 'error' ? '0.0 mm/s' : '2.1 mm/s');
    }
    if (item.key === 'was') {
      setText('wasFlowLabel', `${text(m.was ?? (Number(m.ras || 0) * .12), 2)} m³/h`);
      setText('torqueLabel', status.state === 'warning' ? '91%' : status.state === 'error' ? '100%' : '64%');
      setText('pressureLabel', status.state === 'error' ? '4.9 bar' : '3.2 bar');
    }
  }

  function renderEquipment() {
    registry.forEach(item => {
      const status = latestEffective[item.key] || processState(item);
      document.querySelectorAll(`.gx-equipment-card[data-equipment-key="${item.key}"]`).forEach(card => {
        card.dataset.state = status.state;
        const chip = card.querySelector('.gx-state-chip');
        if (chip) chip.textContent = stateLabel(status.state);
        const value = card.querySelector('[data-equipment-value]');
        if (value) value.textContent = equipmentValue(item);
        card.querySelectorAll('.gx-state-btn').forEach(button => button.classList.toggle('is-selected', button.dataset.setState === status.state));
        const root = card.querySelector('.gx-equipment-stage > svg');
        if (root) updateSingleSvg(root, item);
      });
    });
  }

  function renderAlarms() {
    const active = registry.map(item => ({ item, ...latestEffective[item.key], acknowledged: requested[item.key].acknowledged })).filter(entry => entry.state !== 'on');
    const critical = active.filter(entry => entry.state === 'error').length;
    const advisory = active.length - critical;
    const unacknowledged = active.filter(entry => !entry.acknowledged).length;
    const counter = document.getElementById('gxHeaderAlarm');
    if (counter) {
      counter.innerHTML = `<strong>${active.length}</strong> active alarm${active.length === 1 ? '' : 's'}`;
      counter.classList.toggle('is-clear', active.length === 0);
      counter.classList.toggle('has-alarm', active.length > 0);
    }
    const overviewCount = document.getElementById('kAlarms');
    if (overviewCount) overviewCount.textContent = String(active.length);
    const tiles = document.getElementById('alarmTiles');
    if (tiles) tiles.innerHTML = `<div class="gx-alarm-summary"><article class="gx-alarm-summary-card critical"><span>Critical failures</span><strong>${critical}</strong><small>Equipment trip or failed state</small></article><article class="gx-alarm-summary-card warning"><span>Warnings / stopped</span><strong>${advisory}</strong><small>Advisory attention required</small></article><article class="gx-alarm-summary-card"><span>Unacknowledged</span><strong>${unacknowledged}</strong><small>Operator review pending</small></article></div>`;
    const table = document.getElementById('alarmTable');
    if (table) {
      if (!active.length) table.innerHTML = `<div class="gx-alarm-empty"><strong>All monitored equipment is available.</strong><br>No active simulated alarms or stopped assets.</div>`;
      else table.innerHTML = active.map(entry => `<div class="gx-alarm-row"><span class="gx-alarm-severity ${entry.state}">${entry.state === 'error' ? 'CRITICAL' : entry.state === 'warning' ? 'WARNING' : 'STOPPED'}</span><div class="gx-alarm-copy"><strong>${entry.item.tag} · ${entry.item.name}</strong><small>${entry.reason}</small></div><div class="gx-alarm-actions"><button type="button" class="gx-prevent-btn" data-preventive-equipment="${entry.item.key}">PREVENTIVE MEASURES</button><button type="button" class="gx-ack-btn" data-ack-equipment="${entry.item.key}" ${entry.acknowledged ? 'disabled' : ''}>${entry.acknowledged ? 'ACKNOWLEDGED' : 'ACKNOWLEDGE'}</button></div></div>`).join('');
    }
  }

  function protectAlarmRendering() {
    const tiles = document.getElementById('alarmTiles');
    const table = document.getElementById('alarmTable');
    if (!tiles || !table) return;
    const observer = new MutationObserver(() => {
      const summaryPresent = Boolean(tiles.querySelector('.gx-alarm-summary'));
      const tablePresent = Boolean(table.querySelector('.gx-alarm-row, .gx-alarm-empty'));
      if (!summaryPresent || !tablePresent) renderAlarms();
    });
    observer.observe(tiles, { childList: true, subtree: true });
    observer.observe(table, { childList: true, subtree: true });
  }

  function refreshEffectiveStates() {
    registry.forEach(item => {
      const next = processState(item);
      const record = requested[item.key];
      if (record.lastEffective !== null && record.lastEffective !== next.state) {
        record.acknowledged = false;
        if (record.state === 'on') appendEvent(`${item.tag} ${next.state === 'on' ? 'automatic condition cleared' : next.reason}`);
      }
      record.lastEffective = next.state;
      latestEffective[item.key] = next;
    });
  }

  function renderAll() {
    refreshEffectiveStates();
    applyProcessDependencies();
    renderEquipment();
    renderAlarms();
    const themeButton = document.getElementById('theme');
    if (themeButton) themeButton.textContent = currentTheme() === 'dark' ? 'Light mode' : 'Dark mode';
    const pauseButton = document.getElementById('pause');
    if (pauseButton) pauseButton.textContent = model().running === false ? 'Resume' : 'Pause';
  }

  document.addEventListener('click', event => {
    const stateButton = event.target.closest('.gx-state-btn');
    if (stateButton) setRequestedState(stateButton.dataset.equipmentKey, stateButton.dataset.setState);
    const acknowledgeButton = event.target.closest('[data-ack-equipment]');
    if (acknowledgeButton) {
      const key = acknowledgeButton.dataset.ackEquipment;
      requested[key].acknowledged = true;
      appendEvent(`${byKey[key].tag} condition acknowledged`);
      renderAll();
    }
  });

  const legacyFaultButton = document.getElementById('fault');
  legacyFaultButton?.addEventListener('click', () => setTimeout(() => {
    if (!model().blowerFault && requested.blw.state === 'error') requested.blw.state = 'on';
    requested.blw.acknowledged = false;
    renderAll();
  }, 30));

  const resetButton = document.getElementById('reset');
  resetButton?.addEventListener('click', () => {
    registry.forEach(item => { requested[item.key] = { state: 'on', acknowledged: false, lastEffective: null }; });
    appendEvent('Equipment state console reset');
    setTimeout(renderAll, 40);
  });

  const themeObserver = new MutationObserver(renderAll);
  themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

  window.gxEquipment = {
    setState: setRequestedState,
    clearAll: clearEquipmentStates,
    logEvent: appendEvent,
    render: renderAll,
    getSnapshot: () => registry.map(item => ({
      key: item.key,
      tag: item.tag,
      name: item.name,
      requested: requested[item.key].state,
      effective: (latestEffective[item.key] || processState(item)).state,
      acknowledged: requested[item.key].acknowledged
    }))
  };

  installHeader();
  mountEquipmentSections();
  installNavigationIcons();
  protectAlarmRendering();
  renderAll();
  setInterval(renderAll, 750);
})();

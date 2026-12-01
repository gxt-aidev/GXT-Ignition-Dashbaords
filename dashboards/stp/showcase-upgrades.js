(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const approach = (current, target, factor = .28) => Number(current || target) + (target - Number(current || target)) * factor;
  const jitter = span => (Math.random() - .5) * span;
  const fmt = (value, digits = 1) => Number(value || 0).toFixed(digits);
  const profiles = {
    normal:   { label: 'Normal plant load', inflow: 84, outflow: 79, eq: 64, storage: 78, do: 2.50, turb: .95, chlorine: .64, filterDp: .34, ras: 16, wasFactor: .025, power: 0, hydraulic: 100, solids: 100, blower: 72, dose: 2.8, rate: 1 },
    peak:     { label: 'Peak inflow demand', inflow: 124, outflow: 112, eq: 78, storage: 72, do: 1.75, turb: 2.20, chlorine: .44, filterDp: .58, ras: 23, wasFactor: .032, power: 14, hydraulic: 148, solids: 132, blower: 92, dose: 4.1, rate: .68 },
    low:      { label: 'Low inflow demand', inflow: 52, outflow: 49, eq: 42, storage: 84, do: 3.10, turb: .65, chlorine: .76, filterDp: .20, ras: 9, wasFactor: .018, power: -8, hydraulic: 62, solids: 58, blower: 48, dose: 1.7, rate: 1.65 },
    sludge:   { label: 'High sludge loading', inflow: 96, outflow: 82, eq: 73, storage: 68, do: 1.35, turb: 3.60, chlorine: .48, filterDp: .76, ras: 28, wasFactor: .044, power: 11, hydraulic: 114, solids: 168, blower: 96, dose: 3.8, rate: .82 },
    storm:    { label: 'Storm inflow / hydraulic surge', inflow: 142, outflow: 118, eq: 89, storage: 62, do: 1.55, turb: 4.40, chlorine: .38, filterDp: .82, ras: 26, wasFactor: .038, power: 18, hydraulic: 169, solids: 145, blower: 100, dose: 4.8, rate: .55 },
    recovery: { label: 'Post-upset recovery', inflow: 74, outflow: 70, eq: 58, storage: 74, do: 2.80, turb: 1.25, chlorine: .68, filterDp: .30, ras: 15, wasFactor: .024, power: 3, hydraulic: 88, solids: 82, blower: 66, dose: 2.5, rate: 1.15 }
  };

  const trendDefs = {
    inflow: ['Influent flow', 'm³/h', 1], outflow: ['Treated effluent flow', 'm³/h', 1], eq: ['Equalization level', '%', 1],
    do: ['Aeration dissolved oxygen', 'mg/L', 2], turb: ['Final turbidity', 'NTU', 2], filterDp: ['MMF differential pressure', 'bar', 2],
    chlorine: ['Free residual chlorine', 'mg/L', 2], ras: ['Return activated sludge flow', 'm³/h', 1], was: ['Waste activated sludge flow', 'm³/h', 2],
    ph: ['Effluent pH', 'pH', 2], temperature: ['Wastewater temperature', '°C', 1], conductivity: ['Effluent conductivity', 'µS/cm', 0],
    cod: ['Effluent COD', 'mg/L', 1], bod: ['Effluent BOD₅', 'mg/L', 1], tss: ['Effluent TSS', 'mg/L', 1],
    ammonia: ['Ammonia as N', 'mg/L', 2], nitrate: ['Nitrate as N', 'mg/L', 1], mlss: ['Aeration MLSS', 'mg/L', 0],
    svi: ['Sludge volume index', 'mL/g', 0], orp: ['Aeration ORP', 'mV', 0], airflow: ['Blower air flow', 'Nm³/h', 0],
    sludgeBlanket: ['Clarifier sludge blanket', 'm', 2], energy: ['Plant electrical demand', 'kW', 1]
  };

  const alarmScenarios = {
    screenJam: { label: 'Inlet screen jam', note: 'High screen differential and reduced inlet throughput.', states: { scr: 'error' }, override: { inflow: 28 } },
    influentTrip: { label: 'Influent transfer unavailable', note: 'Incoming hydraulic flow falls while the EQ basin supplies downstream treatment.', states: { scr: 'off', eq: 'warning' }, override: { inflow: 12, eq: 32 } },
    blowerTrip: { label: 'Aeration blower trip', note: 'Aeration air collapses and dissolved oxygen decays toward a critical condition.', states: { blw: 'error', aer: 'warning' }, override: { do: .62 } },
    eqHigh: { label: 'Equalization high-high level', note: 'EQ basin reaches a high-high operating limit during excess inflow.', states: { eq: 'warning' }, override: { eq: 96, inflow: 132 } },
    clarifierBlanket: { label: 'Clarifier blanket rising', note: 'Settled-solids blanket rises with elevated carryover risk.', states: { clr: 'warning', ras: 'warning' }, override: { turb: 5.4, sludgeBlanket: 3.1 } },
    filterDp: { label: 'Filter high differential pressure', note: 'MMF loading increases and a backwash sequence should be reviewed.', states: { mmf: 'warning' }, override: { filterDp: .91, turb: 3.2 } },
    chlorineLow: { label: 'Low disinfectant residual', note: 'Dosing failure lowers residual chlorine through the contact stage.', states: { dos: 'error', cl: 'warning' }, override: { chlorine: .16 } },
    twtHigh: { label: 'Treated-water tank high-high', note: 'Storage approaches overflow protection while export demand remains low.', states: { twt: 'warning' }, override: { storage: 97 } },
    rasTrip: { label: 'RAS pump trip', note: 'Sludge recycle is interrupted and biomass inventory begins to drift.', states: { ras: 'error', aer: 'warning' }, override: { ras: .7, mlss: 2350 } },
    wasTorque: { label: 'WAS pump high torque', note: 'Progressive-cavity pump torque rises during thick sludge handling.', states: { was: 'warning' }, override: { was: 5.2 } },
    multiUpset: { label: 'Multi-stage process upset', note: 'A coordinated training case combining air, filtration and dosing failures.', states: { blw: 'error', aer: 'warning', mmf: 'warning', dos: 'error', cl: 'warning' }, override: { do: .55, turb: 6.2, filterDp: .94, chlorine: .12 } }
  };

  let activeFault = null;
  let sessionKwh = 0;
  let lastEnergyAt = Date.now();
  const history = [];
  const energyHistory = [];
  const derived = {};

  function currentProfile() {
    const key = $('loadScenario')?.value || window.stpScenario || 'normal';
    return profiles[key] || profiles.normal;
  }

  function installScenarioControls() {
    const select = $('loadScenario');
    if (!select) return;
    [['storm', profiles.storm.label], ['recovery', profiles.recovery.label]].forEach(([value, label]) => {
      if (!select.querySelector(`option[value="${value}"]`)) select.add(new Option(label, value));
    });
    select.addEventListener('change', () => {
      window.stpScenario = select.value;
      window.gxEquipment?.logEvent(`Operating condition changed to ${currentProfile().label}`);
      applyProfile(true);
    });
    $('reset')?.addEventListener('click', () => setTimeout(() => {
      activeFault = null;
      window.gxEquipment?.clearAll('reset');
      applyProfile(true);
    }, 60));
    const toolbar = select.closest('.live-toolbar');
    if (!toolbar || $('gxScenarioImpact')) return;
    const panel = document.createElement('div');
    panel.className = 'gx-scenario-impact';
    panel.id = 'gxScenarioImpact';
    panel.innerHTML = '<div class="gx-impact-lead"><div class="metric-icon">↗</div><div><b id="gxImpactName">Plant response</b><small id="gxImpactNote">Scenario changes propagate across hydraulic, biological, filtration, sludge and energy tags.</small></div></div><div class="gx-impact-stat"><span>Hydraulic load</span><strong id="gxHydraulic">—</strong></div><div class="gx-impact-stat"><span>Solids load</span><strong id="gxSolids">—</strong></div><div class="gx-impact-stat"><span>Blower demand</span><strong id="gxBlowerDemand">—</strong></div><div class="gx-impact-stat"><span>Chemical dose</span><strong id="gxDose">—</strong></div>';
    toolbar.insertAdjacentElement('afterend', panel);
    document.querySelectorAll('.live-label').forEach(label => { label.innerHTML = '<span class="led"></span> IGNITION DEMO · LIVE TAGS'; });
    const navFoot = document.querySelector('.nav-foot');
    if (navFoot) navFoot.innerHTML = '<span class="led"></span> IGNITION DEMO<br><small>Simulated PLC tags · training only</small>';
  }

  function updateScenarioImpact() {
    const p = currentProfile();
    if ($('gxImpactName')) $('gxImpactName').textContent = p.label;
    if ($('gxHydraulic')) $('gxHydraulic').textContent = `${p.hydraulic}%`;
    if ($('gxSolids')) $('gxSolids').textContent = `${p.solids}%`;
    if ($('gxBlowerDemand')) $('gxBlowerDemand').textContent = `${p.blower}%`;
    if ($('gxDose')) $('gxDose').textContent = `${p.dose.toFixed(1)} L/h`;
    const note = activeFault ? `Manual condition active: ${activeFault.label}` : 'Scenario changes propagate through hydraulic, biological, filtration, sludge and energy tags.';
    if ($('gxImpactNote')) $('gxImpactNote').textContent = note;
    document.querySelectorAll('.gx-equipment-stage svg .motion, .gx-equipment-stage svg [class*="flow"], .gx-equipment-stage svg [class*="spin"]').forEach(node => {
      node.style.animationDuration = `${p.rate}s`;
    });
  }

  function computeDerived(m, p) {
    const load = p.solids / 100;
    derived.was = clamp(m.inflow * p.wasFactor + jitter(.08), .45, 6.5);
    derived.ph = clamp(7.28 - (load - 1) * .22 + jitter(.05), 6.55, 7.75);
    derived.temperature = clamp(26.2 + Math.sin((m.t || 0) / 150) * 1.2 + jitter(.18), 21, 32);
    derived.conductivity = clamp(780 + (load - 1) * 165 + jitter(16), 540, 1280);
    derived.cod = clamp(24 + (load - 1) * 32 + m.turb * 2.6 + jitter(2.5), 14, 105);
    derived.bod = clamp(6.8 + (load - 1) * 11 + m.turb * .8 + jitter(.8), 3.5, 42);
    derived.tss = clamp(7 + m.turb * 4.2 + (load - 1) * 9 + jitter(1.2), 4, 58);
    derived.ammonia = clamp(.55 + Math.max(0, 2.1 - m.do) * 1.15 + (load - 1) * .8 + jitter(.1), .18, 5.8);
    derived.nitrate = clamp(8.6 + Math.max(0, m.do - 1.4) * 2.1 - (load - 1) * 1.4 + jitter(.25), 3.2, 16);
    derived.mlss = clamp(3300 + (load - 1) * 1050 + (m.ras - 16) * 18 + jitter(45), 2100, 5200);
    derived.svi = clamp(105 + (load - 1) * 54 + Math.max(0, 1.5 - m.do) * 38 + jitter(3), 72, 205);
    derived.orp = clamp(165 + (m.do - 2.1) * 62 - (load - 1) * 38 + jitter(5), 55, 285);
    derived.airflow = clamp(p.blower * 13.2 + jitter(18), 390, 1375);
    derived.sludgeBlanket = clamp(1.15 + (load - 1) * 1.35 + Math.max(0, 15 - m.ras) * .025 + jitter(.05), .55, 3.5);
    derived.energy = clamp(25 + m.inflow * .19 + p.blower * .23 + p.power + (m.blowerFault ? -10 : 0), 20, 84);
    if (activeFault?.override) Object.assign(derived, activeFault.override);
  }

  function applyProfile(immediate = false) {
    const m = window.stpModel;
    if (!m) return;
    const p = currentProfile();
    const f = immediate ? .78 : .32;
    const targets = ['inflow', 'outflow', 'eq', 'storage', 'do', 'turb', 'chlorine', 'filterDp', 'ras'];
    targets.forEach(key => {
      let target = p[key];
      if (activeFault?.override && Object.prototype.hasOwnProperty.call(activeFault.override, key)) target = activeFault.override[key];
      const span = ['chlorine', 'filterDp'].includes(key) ? .008 : key === 'do' ? .035 : key === 'turb' ? .06 : .35;
      m[key] = approach(m[key], target + jitter(span), f);
    });
    computeDerived(m, p);
    m.was = derived.was;
    m.airflow = derived.airflow;
    m.sludgeBlanket = derived.sludgeBlanket;
    updateScenarioImpact();
    updateDirectBindings(m);
    document.dispatchEvent(new CustomEvent('gx-showcase-update', { detail: { profile: p, derived } }));
  }

  function updateDirectBindings(m) {
    document.querySelectorAll('[data-bind]').forEach(node => {
      const key = node.dataset.bind;
      const value = Object.prototype.hasOwnProperty.call(derived, key) ? derived[key] : m[key];
      if (!Number.isFinite(Number(value))) return;
      node.textContent = `${Number(value).toFixed(Number(node.dataset.dec ?? 1))}${node.dataset.unit ? ` ${node.dataset.unit}` : ''}`;
    });
    const direct = { kIn: [m.inflow, 1, ''], kOut: [m.outflow, 1, ''], kEq: [m.eq, 1, '%'], kDo: [m.do, 2, ''], kTu: [m.turb, 2, ''] };
    Object.entries(direct).forEach(([id, [value, digits, unit]]) => { if ($(id)) $(id).textContent = `${fmt(value, digits)}${unit}`; });
    if ($('sludgeRasFlow')) $('sludgeRasFlow').textContent = `${fmt(m.ras, 1)} m³/h`;
    if ($('sludgeWasFlow')) $('sludgeWasFlow').textContent = `${fmt(derived.was, 2)} m³/h`;
    if ($('sludgeBlanket')) $('sludgeBlanket').textContent = `${fmt(derived.sludgeBlanket, 2)} m`;
    if ($('simCondition')) $('simCondition').textContent = ({ normal: 'NORMAL', peak: 'PEAK LOAD', low: 'LOW LOAD', sludge: 'HIGH SOLIDS', storm: 'STORM SURGE', recovery: 'RECOVERY' }[$('loadScenario')?.value] || 'NORMAL');
  }

  function installAlarmConsole() {
    const page = $('page-alarms');
    const heading = page?.querySelector('.page-heading');
    if (!page || !heading || $('gxAlarmConsole')) return;
    const consolePanel = document.createElement('section');
    consolePanel.className = 'gx-alarm-console';
    consolePanel.id = 'gxAlarmConsole';
    consolePanel.innerHTML = `<div class="gx-console-head"><div><h3>Manual scenario & alarm injection</h3><p>Run operator-training conditions across equipment states, process tags, alarms and the event journal.</p></div><span class="gx-manual-badge">MANUAL · DEMO ONLY</span></div><div class="gx-console-controls"><select id="gxAlarmScenario" aria-label="Select alarm scenario">${Object.entries(alarmScenarios).map(([key, item]) => `<option value="${key}">${item.label}</option>`).join('')}</select><button id="gxActivateAlarm" type="button">Activate condition</button><button id="gxRandomAlarm" class="gx-random-btn" type="button">Random condition</button><button id="gxClearAlarm" class="gx-clear-btn" type="button">Clear injected</button></div><div class="gx-console-status"><strong id="gxConsoleState">READY</strong><span id="gxConsoleNote">Select a condition to demonstrate cause, plant response and alarm handling.</span></div>`;
    heading.insertAdjacentElement('afterend', consolePanel);
    $('gxActivateAlarm').addEventListener('click', () => activateAlarm($('gxAlarmScenario').value));
    $('gxRandomAlarm').addEventListener('click', () => {
      const keys = Object.keys(alarmScenarios);
      const key = keys[Math.floor(Math.random() * keys.length)];
      $('gxAlarmScenario').value = key;
      activateAlarm(key);
    });
    $('gxClearAlarm').addEventListener('click', clearAlarm);
    $('gxAlarmScenario').addEventListener('change', () => {
      const item = alarmScenarios[$('gxAlarmScenario').value];
      $('gxConsoleNote').textContent = item.note;
      $('gxConsoleState').textContent = 'SELECTED';
    });
  }

  function activateAlarm(key) {
    const scenario = alarmScenarios[key];
    if (!scenario || !window.gxEquipment) return;
    window.gxEquipment.clearAll('scenario');
    activeFault = scenario;
    Object.entries(scenario.states).forEach(([equipment, state]) => window.gxEquipment.setState(equipment, state, 'scenario'));
    window.gxEquipment.logEvent(`SCENARIO ACTIVE · ${scenario.label} · ${scenario.note}`);
    $('gxConsoleState').textContent = 'ACTIVE';
    $('gxConsoleNote').textContent = scenario.note;
    applyProfile(true);
    window.gxEquipment.render();
  }

  function clearAlarm() {
    activeFault = null;
    window.gxEquipment?.clearAll('scenario');
    if ($('gxConsoleState')) $('gxConsoleState').textContent = 'CLEARED';
    if ($('gxConsoleNote')) $('gxConsoleNote').textContent = 'Injected equipment states and process overrides cleared; the plant is returning to the selected operating condition.';
    applyProfile(true);
  }

  function snapshot() {
    const m = window.stpModel || {};
    return { at: Date.now(), inflow: m.inflow, outflow: m.outflow, eq: m.eq, do: m.do, turb: m.turb, filterDp: m.filterDp, chlorine: m.chlorine, ras: m.ras, ...derived };
  }

  function seedHistory() {
    applyProfile(true);
    const now = Date.now();
    const base = snapshot();
    for (let i = 119; i >= 0; i--) {
      const phase = i / 13;
      const point = { ...base, at: now - i * 2000 };
      Object.keys(trendDefs).forEach(key => {
        if (!Number.isFinite(Number(point[key]))) point[key] = 0;
        const magnitude = Math.max(Math.abs(point[key]) * .018, ['ph', 'filterDp', 'chlorine'].includes(key) ? .012 : .05);
        point[key] += Math.sin(phase + key.length) * magnitude + jitter(magnitude * .35);
      });
      history.push(point);
    }
  }

  function installHistorian() {
    const page = $('page-trends');
    const heading = page?.querySelector('.page-heading');
    if (!page || !heading || $('gxHistorian')) return;
    const panel = document.createElement('article');
    panel.className = 'gx-historian';
    panel.id = 'gxHistorian';
    panel.innerHTML = `<div class="gx-history-top"><div><h3>Process historian · rolling six-minute window</h3><p>Industrial STP tags update every two seconds and respond to operating conditions and manually injected faults.</p></div><div class="gx-history-controls"><span class="metric-badge">23 LIVE TAGS</span><select class="gx-trend-select" id="gxTrendSelect" aria-label="Select historian tag">${Object.entries(trendDefs).map(([key, def]) => `<option value="${key}">${def[0]}</option>`).join('')}</select></div></div><div class="gx-chart-wrap"><svg id="gxTrendSvg" role="img" aria-label="Selected STP historian trend" viewBox="0 0 920 276" preserveAspectRatio="none"><defs><linearGradient id="gxArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1598b8" stop-opacity=".25"/><stop offset="1" stop-color="#1598b8" stop-opacity="0"/></linearGradient></defs><g id="gxTrendGrid"></g><path id="gxTrendArea" class="gx-trend-area"></path><polyline id="gxTrendLine" class="gx-trend-line"></polyline></svg></div><div class="gx-trend-summary" id="gxTrendSummary"></div><div class="gx-tag-title"><b>Current process tag matrix</b><small>Indicative online instruments · lab validation still required</small></div><div class="gx-tag-grid" id="gxTagGrid"></div>`;
    heading.insertAdjacentElement('afterend', panel);
    $('gxTrendSelect').addEventListener('change', renderHistorian);
    renderHistorian();
  }

  function renderHistorian() {
    if (!$('gxTrendLine') || !history.length) return;
    const key = $('gxTrendSelect')?.value || 'inflow';
    const [label, unit, digits] = trendDefs[key];
    const values = history.map(point => Number(point[key])).filter(Number.isFinite);
    const min = Math.min(...values), max = Math.max(...values), span = Math.max(.001, max - min);
    const points = values.map((value, index) => `${(index / Math.max(1, values.length - 1) * 920).toFixed(1)},${(244 - (value - min) / span * 205).toFixed(1)}`);
    $('gxTrendLine').setAttribute('points', points.join(' '));
    $('gxTrendArea').setAttribute('d', `M${points.join(' L')} L920 254 L0 254 Z`);
    let grid = '';
    for (let i = 0; i < 5; i++) {
      const y = 39 + i * 51.25;
      const value = max - i * span / 4;
      grid += `<line class="gx-gridline" x1="54" y1="${y}" x2="920" y2="${y}"/><text class="gx-chart-label" x="2" y="${y + 3}">${value.toFixed(digits)} ${unit}</text>`;
    }
    for (let i = 0; i < 7; i++) grid += `<line class="gx-gridline" x1="${54 + i * 144.3}" y1="28" x2="${54 + i * 144.3}" y2="254" opacity=".5"/>`;
    $('gxTrendGrid').innerHTML = grid;
    const latest = values.at(-1), first = values[0], avg = values.reduce((a, b) => a + b, 0) / values.length;
    const change = latest - first;
    $('gxTrendSummary').innerHTML = [['Selected tag', label], ['Latest', `${latest.toFixed(digits)} ${unit}`], ['Minimum', `${min.toFixed(digits)} ${unit}`], ['Maximum', `${max.toFixed(digits)} ${unit}`], ['Six-minute change', `${change >= 0 ? '+' : ''}${change.toFixed(digits)} ${unit}`]].map(([name, value], index) => `<div class="gx-summary-item"><span>${name}</span><strong${index === 1 ? ' class="good"' : ''}>${value}</strong></div>`).join('');
    renderTagMatrix();
  }

  function renderTagMatrix() {
    if (!$('gxTagGrid')) return;
    const m = window.stpModel || {};
    const tags = [
      ['FIT-101', 'Influent flow', m.inflow, 'm³/h', 1], ['LIT-101', 'EQ basin level', m.eq, '%', 1], ['AIT-201', 'Aeration DO', m.do, 'mg/L', 2], ['FIT-401', 'RAS recycle', m.ras, 'm³/h', 1],
      ['AIT-301', 'Effluent pH', derived.ph, 'pH', 2], ['AIT-302', 'Effluent turbidity', m.turb, 'NTU', 2], ['AIT-303', 'Free chlorine', m.chlorine, 'mg/L', 2], ['PDIT-401', 'MMF differential', m.filterDp, 'bar', 2],
      ['AIT-211', 'MLSS', derived.mlss, 'mg/L', 0], ['LAB-212', 'SVI', derived.svi, 'mL/g', 0], ['AIT-213', 'Ammonia-N', derived.ammonia, 'mg/L', 2], ['AIT-214', 'Nitrate-N', derived.nitrate, 'mg/L', 1],
      ['LAB-501', 'Effluent COD', derived.cod, 'mg/L', 1], ['LAB-502', 'Effluent BOD₅', derived.bod, 'mg/L', 1], ['LAB-503', 'Effluent TSS', derived.tss, 'mg/L', 1], ['PWR-001', 'Plant demand', derived.energy, 'kW', 1]
    ];
    $('gxTagGrid').innerHTML = tags.map(([tag, label, value, unit, digits]) => {
      const warning = (tag === 'AIT-201' && value < 1.4) || (tag === 'AIT-302' && value > 4) || (tag === 'AIT-303' && value < .35) || (tag === 'PDIT-401' && value > .7);
      const bad = (tag === 'AIT-201' && value < .8) || (tag === 'AIT-303' && value < .2);
      return `<div class="gx-tag ${bad ? 'bad' : warning ? 'warn' : ''}"><span>${label}</span><strong>${fmt(value, digits)} ${unit}</strong><small>${tag}</small></div>`;
    }).join('');
  }

  function installEnergyDashboard() {
    const page = $('page-energy');
    const heading = page?.querySelector('.page-heading');
    if (!page || !heading || $('gxEnergyDashboard')) return;
    const panel = document.createElement('article');
    panel.className = 'gx-energy-dashboard';
    panel.id = 'gxEnergyDashboard';
    panel.innerHTML = '<div><h3>Energy, asset health & predictive maintenance</h3><p>Dynamic estimates combine simulated throughput, aeration loading, equipment condition and run-time signals.</p></div><div class="gx-energy-kpis" id="gxEnergyKpis"></div><div class="gx-energy-main"><section class="gx-energy-panel"><h4>Electrical load allocation</h4><div id="gxLoadBreakdown"></div></section><section class="gx-energy-panel"><h4>Demand history · six minutes</h4><svg class="gx-energy-spark" id="gxEnergySpark" viewBox="0 0 500 106" preserveAspectRatio="none"><path d="M0 95H500 M0 53H500 M0 11H500" stroke="var(--border)"/><polyline id="gxEnergyLine" points=""/></svg><div class="helper" id="gxEnergyInsight">Aeration is normally the largest controllable electrical load.</div></section></div><div class="gx-maint-grid" id="gxMaintGrid"></div>';
    heading.insertAdjacentElement('afterend', panel);
    renderEnergy();
  }

  function renderEnergy() {
    if (!$('gxEnergyDashboard')) return;
    const now = Date.now();
    sessionKwh += derived.energy * Math.max(0, now - lastEnergyAt) / 3600000;
    lastEnergyAt = now;
    energyHistory.push(derived.energy);
    if (energyHistory.length > 180) energyHistory.shift();
    const m = window.stpModel || {};
    const specific = derived.energy / Math.max(1, m.outflow);
    const blowerShare = currentProfile().blower * .23 / Math.max(1, derived.energy) * 100;
    const daily = derived.energy * 24;
    const co2 = daily * .71;
    const kpis = [['Plant demand', `${fmt(derived.energy, 1)} kW`], ['Specific energy', `${fmt(specific, 2)} kWh/m³`], ['Aeration share', `${fmt(blowerShare, 0)}%`], ['Session energy', `${fmt(sessionKwh, 2)} kWh`], ['24 h projection', `${fmt(daily, 0)} kWh`], ['CO₂ estimate', `${fmt(co2, 0)} kg/day`]];
    $('gxEnergyKpis').innerHTML = kpis.map(([label, value]) => `<div class="gx-energy-kpi"><span>${label}</span><strong>${value}</strong></div>`).join('');
    const loads = [
      ['Aeration blowers', currentProfile().blower * .23], ['Pumping systems', m.inflow * .105], ['Mixers & screens', 5.8 + currentProfile().solids * .016], ['Filtration', 3.7 + m.filterDp * 6.5], ['Dosing & auxiliary', 3.1 + currentProfile().dose * .55]
    ];
    const loadMax = Math.max(...loads.map(item => item[1]));
    $('gxLoadBreakdown').innerHTML = loads.map(([label, value]) => `<div class="gx-load-row"><span>${label}</span><div class="gx-load-bar"><i style="width:${value / loadMax * 100}%"></i></div><strong>${fmt(value, 1)} kW</strong></div>`).join('');
    const min = Math.min(...energyHistory), max = Math.max(...energyHistory), span = Math.max(1, max - min);
    $('gxEnergyLine').setAttribute('points', energyHistory.map((value, index) => `${index / Math.max(1, energyHistory.length - 1) * 500},${96 - (value - min) / span * 82}`).join(' '));
    $('gxEnergyInsight').textContent = currentProfile() === profiles.storm ? 'Storm loading has increased pumping, aeration and filtration demand.' : m.blowerFault ? 'Blower trip reduced immediate demand but threatens biological performance.' : `Selected condition: ${currentProfile().label}. Demand follows the entire process load.`;
    renderMaintenance();
  }

  function renderMaintenance() {
    if (!$('gxMaintGrid')) return;
    const states = Object.fromEntries((window.gxEquipment?.getSnapshot() || []).map(item => [item.key, item.effective]));
    const m = window.stpModel || {};
    const assets = [
      ['blw', 'BLW-101', 'Aeration blower', 12864, 2.6, 63], ['ras', 'RAS-101', 'Return sludge pump', 9342, 2.2, 58], ['was', 'WAS-101', 'Waste sludge pump', 6211, 3.1, 61],
      ['eq', 'MIX-101', 'Equalization mixer', 14870, 1.8, 54], ['scr', 'SCR-101', 'Mechanical bar screen', 7855, 2.4, 57], ['mmf', 'MMF-101', 'Multimedia filter', 11208, 1.2, 48]
    ];
    $('gxMaintGrid').innerHTML = assets.map(([key, tag, name, baseHours, baseVibration, baseTemp], index) => {
      const state = states[key] || 'on';
      const distress = state === 'error' ? 34 : state === 'warning' ? 17 : state === 'off' ? 8 : 0;
      const processStress = key === 'mmf' ? Math.max(0, m.filterDp - .4) * 30 : key === 'blw' ? Math.max(0, 1.8 - m.do) * 5 : key === 'was' ? Math.max(0, currentProfile().solids - 100) * .08 : 0;
      const health = clamp(Math.round(96 - distress - processStress - index), 42, 98);
      const vibration = baseVibration + distress * .045 + processStress * .025 + Math.sin((m.t || 0) / 22 + index) * .1;
      const temperature = baseTemp + distress * .22 + processStress * .1 + Math.sin((m.t || 0) / 35 + index) * .5;
      const service = clamp(Math.round((health - 42) * .9), 2, 52);
      const cls = health < 65 ? 'bad' : health < 82 ? 'warn' : '';
      return `<article class="gx-maint-card ${cls}"><div class="gx-maint-head"><b>${tag}</b><span class="gx-health">${health}% HEALTH</span></div><small>${name} · ${state.toUpperCase()}</small><div class="gx-maint-data"><div><span>Run hours</span><strong>${Math.round(baseHours + (m.t || 0) / 3600).toLocaleString()} h</strong></div><div><span>Vibration</span><strong>${fmt(vibration, 1)} mm/s</strong></div><div><span>Bearing</span><strong>${fmt(temperature, 0)} °C</strong></div><div><span>Next service</span><strong>${service} days</strong></div><div><span>Starts</span><strong>${(1120 + index * 337).toLocaleString()}</strong></div><div><span>State</span><strong>${state.toUpperCase()}</strong></div></div></article>`;
    }).join('');
  }

  function tick() {
    applyProfile(false);
    history.push(snapshot());
    if (history.length > 180) history.shift();
    renderHistorian();
    renderEnergy();
  }

  installScenarioControls();
  installAlarmConsole();
  seedHistory();
  installHistorian();
  installEnergyDashboard();
  updateScenarioImpact();
  window.gxShowcase = { profiles, alarmScenarios, activateAlarm, clearAlarm, history, derived };
  setInterval(tick, 2000);
})();

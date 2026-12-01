(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const fmt = (value, digits = 1) => Number(value || 0).toFixed(digits);
  const money = value => `${value < 0 ? '−' : ''}₹${(Math.abs(value) / 100000).toFixed(2)}L`;
  const plants = {
    ahmedabad: { rank: 1, city: 'Ahmedabad', site: 'Vasna STP cluster', capacity: 240, process: 'Activated Sludge Process', population: '56.42 lakh', status: 'online', sync: 'Live simulated tags', x: 390, y: 165, flowScale: 1.12, qualityBias: .08, reuse: .52 },
    surat: { rank: 2, city: 'Surat', site: 'Singanpore STP', capacity: 255, process: 'Municipal biological treatment', population: '44.68 lakh', status: 'online', sync: 'Live simulated tags', x: 410, y: 390, flowScale: 1.08, qualityBias: -.08, reuse: .63 },
    vadodara: { rank: 3, city: 'Vadodara', site: 'Atladara STP', capacity: 84, process: 'NGT-compliant treatment train', population: '17.52 lakh', status: 'maintenance', sync: 'Maintenance simulation', x: 420, y: 265, flowScale: .91, qualityBias: .12, reuse: .44 },
    rajkot: { rank: 4, city: 'Rajkot', site: 'Raiya STP', capacity: 51, process: 'Activated Sludge Process', population: '13.23 lakh', status: 'online', sync: 'Live simulated tags', x: 190, y: 275, flowScale: .78, qualityBias: .18, reuse: .36 },
    bhavnagar: { rank: 5, city: 'Bhavnagar', site: 'Kumbharwada STP', capacity: 30, process: 'UASB / SBR upgrade reference', population: '6.06 lakh', status: 'offline', sync: 'Last simulated sync · 18 min ago', x: 300, y: 325, flowScale: .62, qualityBias: .28, reuse: .31 }
  };

  const preventive = {
    scr: { tag: 'SCR-101', name: 'Mechanical bar screen', immediate: ['Place the screen channel in a safe isolated condition and start the duty standby channel if available.', 'Confirm motor overload, rake travel and upstream high-level indications from the HMI.', 'Remove accumulated debris only after lockout/tagout and zero-energy verification.'], checks: ['Inspect rake teeth, chain tension, sprockets and limit switches.', 'Check gearbox oil, motor current imbalance and torque limiter condition.', 'Verify upstream/downstream level instruments and clean impulse points.'], restart: 'Restart only when the channel is clear, guards are fitted, motor current is within the site limit and two complete rake cycles finish without overload.' },
    eq: { tag: 'EQ-101 / MIX-101', name: 'Equalization basin and mixer', immediate: ['Verify basin level with a secondary indication before changing flows.', 'Start the standby mixer or reduce incoming load if mixing is inadequate.', 'Keep personnel clear of the basin and isolate the mixer before inspection.'], checks: ['Check level transmitter fouling and compare against local gauge.', 'Inspect mixer vibration, gearbox temperature, shaft coupling and seal condition.', 'Confirm inlet/outlet valves and downstream pumping availability.'], restart: 'Return to automatic control after level agreement is restored, vibration is acceptable and the mixer runs for 15 minutes without a temperature rise.' },
    aer: { tag: 'AER-101', name: 'Fine-bubble aeration basin', immediate: ['Confirm the dissolved-oxygen reading using the redundant probe or portable meter.', 'Increase available air gradually and preserve a minimum safe DO for the biomass.', 'Reduce hydraulic or organic loading if oxygen continues to fall.'], checks: ['Clean and calibrate the DO probe.', 'Inspect air-header pressure, diffuser distribution and basin mixing.', 'Check MLSS, ammonia and ORP for biological stress.'], restart: 'Resume normal loading only after DO remains above the operating target and ammonia/ORP trends show stable biological recovery.' },
    blw: { tag: 'BLW-101', name: 'Roots blower package', immediate: ['Start the standby blower if permissives are healthy and open the correct discharge path.', 'Stop and electrically isolate the failed blower; do not repeatedly reset an overload.', 'Maintain basin mixing and monitor DO, ammonia and air-header pressure.'], checks: ['Inspect MCC/VFD trip history, phase current and insulation condition.', 'Check inlet filter restriction, belts/coupling, lubrication and discharge check valve.', 'Inspect bearing vibration/temperature and verify the rotor turns freely after isolation.'], restart: 'Restart under supervision only after the trip cause is removed, rotation is free, oil level is correct and no abnormal vibration, temperature or current is present.' },
    clr: { tag: 'CLR-101', name: 'Secondary clarifier', immediate: ['Verify sludge blanket depth manually and increase RAS carefully if capacity is available.', 'Reduce hydraulic loading if solids carryover or high torque is observed.', 'Stop the scraper drive if mechanical obstruction or structural contact is suspected.'], checks: ['Inspect bridge drive, torque switch, scraper arms and centre bearing.', 'Confirm RAS/WAS pump availability and valve positions.', 'Review SVI, MLSS, surface solids and effluent turbidity trends.'], restart: 'Restore the scraper only after the mechanism is unobstructed, torque is normal and the sludge blanket is returning to the control band.' },
    mmf: { tag: 'MMF-101', name: 'Multimedia pressure filter', immediate: ['Place the filter out of service if differential pressure or turbidity exceeds the site limit.', 'Transfer flow to a standby filter and initiate the approved backwash sequence.', 'Verify no valve is trapped between positions.'], checks: ['Confirm inlet/outlet pressure transmitters and impulse lines.', 'Inspect actuator feedback, underdrain performance and backwash flow.', 'Check media loss, mudball formation and post-backwash turbidity.'], restart: 'Return to filtration after a complete backwash, normal valve proof, stable differential pressure and acceptable filtered-water turbidity.' },
    dos: { tag: 'DOS-101', name: 'Hypochlorite dosing skid', immediate: ['Start the standby metering pump and verify chemical is reaching the injection point.', 'Use required chemical PPE and contain any leak before approaching the skid.', 'Increase monitoring frequency for residual chlorine and contact time.'], checks: ['Check day-tank level, suction strainer, foot valve and air locking.', 'Inspect diaphragm, check valves, pulsation dampener and discharge pressure.', 'Calibrate the residual analyzer and confirm dosing-stroke feedback.'], restart: 'Return to automatic dosing only after leak-free operation, stable discharge pressure and residual chlorine is within the approved operating band.' },
    cl: { tag: 'CL-101', name: 'Chlorine contact tank', immediate: ['Verify analyzer accuracy with a grab sample before adjusting dose.', 'Confirm the dosing skid and tank hydraulic path are available.', 'Prevent discharge or reuse if required residual/contact time is not achieved.'], checks: ['Inspect analyzer flow cell, reagent/optical condition and sample line.', 'Check baffle short-circuiting indications, level and flow.', 'Review upstream turbidity because high solids increase disinfectant demand.'], restart: 'Release treated water only after validated residual, contact time and final-quality requirements are met.' },
    twt: { tag: 'TWT-101', name: 'Treated-water storage tank', immediate: ['Verify level using an independent indication.', 'Reduce inlet or increase controlled export if high-high level is confirmed.', 'Check overflow route and keep the area secure.'], checks: ['Inspect level transmitter, vent, overflow and inlet/outlet valve feedback.', 'Confirm downstream demand and pump availability.', 'Check for leakage, abnormal settlement and water-quality hold time.'], restart: 'Restore automatic level control after instrument agreement, valve proof and a stable level trend inside the operating band.' },
    ras: { tag: 'RAS-101', name: 'Return-sludge pump', immediate: ['Start the standby RAS pump and confirm discharge flow.', 'Stop and isolate the failed pump; avoid dry running or repeated restart attempts.', 'Monitor sludge blanket, MLSS and aeration-basin solids inventory.'], checks: ['Inspect suction blockage, impeller fouling and non-return valve.', 'Check motor current, coupling alignment, seal leakage and bearing vibration.', 'Verify flowmeter and discharge pressure against pump curve.'], restart: 'Restart when the wet end is clear, shaft turns freely, seal condition is acceptable and current/vibration remain normal at operating flow.' },
    was: { tag: 'WAS-101', name: 'Progressive-cavity waste-sludge pump', immediate: ['Stop the pump on high torque and isolate electrical and sludge pressure sources.', 'Relieve a blocked discharge safely and confirm the pump has not run dry.', 'Use the standby wasting route to maintain the sludge-age target.'], checks: ['Inspect suction solids, discharge restriction and valve position.', 'Check stator swelling/wear, eccentric rotor, coupling and gearbox.', 'Review torque, current, discharge pressure and dry-run protection history.'], restart: 'Restart at low speed only after free rotation, correct valve lineup and adequate suction; increase speed gradually while confirming stable torque and pressure.' }
  };

  const assets = [
    ['scr','SCR-101','Mechanical bar screen',9,3.8,'Motor current'], ['eq','MIX-101','Equalization mixer',12,5.1,'Vibration'], ['aer','AER-101','Aeration diffuser system',5,2.9,'Air efficiency'],
    ['blw','BLW-101','Roots blower package',8,3.6,'Specific power'], ['clr','CLR-101','Clarifier scraper drive',15,6.2,'Drive torque'], ['mmf','MMF-101','Multimedia pressure filter',10,4.8,'Differential pressure'],
    ['dos','DOS-101','Hypochlorite dosing skid',6,3.2,'Stroke/current'], ['cl','CL-101','Contact tank instruments',7,2.6,'Analyzer drift'], ['twt','TWT-101','Treated-water storage tank',20,7.1,'Level variance'],
    ['ras','RAS-101','Return-sludge pump',8,4.4,'Vibration/current'], ['was','WAS-101','Waste-sludge pump',7,4.1,'Drive torque']
  ];

  let selectedPlant = null;
  let financeRange = 7;
  let lifecycleFilter = 'all';
  let aiSuggestionToken = 0;
  let activeAiSuggestions = [];

  function statusLabel(status) { return status === 'online' ? 'ONLINE' : status === 'offline' ? 'OFFLINE' : 'MAINTENANCE'; }

  function installPlantNetwork() {
    const page = $('page-overview');
    if (!page || $('gxPlantNetwork')) return;
    const network = document.createElement('section');
    network.id = 'gxPlantNetwork';
    network.className = 'gx-plant-network';
    page.prepend(network);
    if (!location.hash || location.hash === '#overview') document.body.classList.add('gx-network-selecting');
    renderPlantNetwork();
    document.addEventListener('click', event => {
      const select = event.target.closest('[data-select-plant]');
      if (select) choosePlant(select.dataset.selectPlant);
      if (event.target.closest('#gxBackToMap')) showPlantMap();
    });
    document.addEventListener('keydown', event => {
      const marker = event.target.closest('[data-select-plant]');
      if (marker && (event.key === 'Enter' || event.key === ' ')) { event.preventDefault(); choosePlant(marker.dataset.selectPlant); }
    });
  }

  function mapMarkup() {
    const markers = Object.entries(plants).map(([key, plant]) => `<g class="gx-map-marker ${plant.status}" data-select-plant="${key}" role="button" tabindex="0" aria-label="Select ${plant.city} ${plant.site}, ${statusLabel(plant.status)}"><circle cx="${plant.x}" cy="${plant.y}" r="9"/><text x="${plant.x + 15}" y="${plant.y - 3}">${plant.city}</text><text class="gx-map-sub" x="${plant.x + 15}" y="${plant.y + 10}">${plant.site}</text></g>`).join('');
    return `<svg class="gx-gujarat-map" viewBox="0 0 560 485" role="img" aria-label="Gujarat operations map with five selectable STP locations"><path class="gx-map-outline" d="M80 48L174 39L224 60L278 47L329 68L397 62L445 91L455 136L438 172L461 206L443 241L424 277L409 324L386 365L372 430L337 466L304 438L286 386L262 354L225 373L181 358L148 323L113 306L78 274L41 247L24 207L48 173L31 135L65 107Z"/><path class="gx-map-coast" d="M78 274Q118 252 147 270T208 257Q239 247 262 276T306 292Q333 300 347 329"/><path class="gx-map-coast" d="M225 373Q250 333 286 318T351 298"/>${markers}<text x="75" y="92" fill="#7b9dad" font-size="10" font-weight="800">KUTCH</text><text x="120" y="336" fill="#7b9dad" font-size="10" font-weight="800">SAURASHTRA</text><text x="382" y="445" fill="#7b9dad" font-size="9" font-weight="800">SOUTH GUJARAT</text></svg>`;
  }

  function renderPlantNetwork() {
    const host = $('gxPlantNetwork');
    if (!host) return;
    if (selectedPlant) {
      const p = selectedPlant;
      host.innerHTML = `<div class="gx-selected-site ${p.status}"><div class="gx-selected-site-main"><span class="gx-selected-dot"></span><div><h3>${p.city} · ${p.site}</h3><p>${p.process} · ${p.capacity} MLD representative capacity · ${p.sync}</p></div></div><div class="gx-selected-meta"><div><span>Network state</span><strong>${statusLabel(p.status)}</strong></div><div><span>2011 population</span><strong>${p.population}</strong></div><div><span>Data mode</span><strong>${p.status === 'offline' ? 'LAST SNAPSHOT' : 'SIMULATED LIVE'}</strong></div></div><button id="gxBackToMap" class="gx-back-map" type="button">← Select another plant</button></div>`;
      return;
    }
    host.innerHTML = `<div class="gx-network-shell"><article class="gx-map-card"><div class="gx-network-head"><div><h3>Gujarat multi-plant operations map</h3><p>Select a representative municipal STP to open its simulated process, alarms, trends, maintenance and cost data.</p></div><span class="gx-network-count">5 CITY PLANTS</span></div>${mapMarkup()}<div class="gx-map-legend"><span><i style="background:#1aa383"></i>Online</span><span><i style="background:#d58a19"></i>Maintenance</span><span><i style="background:#c23b49"></i>Offline</span></div><div class="gx-map-note">City ranking uses 2011 population references. Representative STP names and capacities are based on public municipal/government records. Connectivity and status indicators are intentionally simulated for this demonstration.</div></article><aside class="gx-site-directory"><div class="gx-network-head"><div><h3>Plant directory</h3><p>Operations portfolio · click any plant to continue</p></div></div><div class="gx-site-list">${Object.entries(plants).map(([key, p]) => `<button class="gx-site-button" data-select-plant="${key}" type="button"><span class="gx-site-rank">0${p.rank}</span><span class="gx-site-copy"><strong>${p.city} · ${p.site}</strong><small>${p.capacity} MLD · ${p.process}<br>Population reference ${p.population}</small></span><span class="gx-site-status ${p.status}">${statusLabel(p.status)}</span></button>`).join('')}</div></aside></div>`;
  }

  function choosePlant(key) {
    const p = plants[key];
    if (!p) return;
    selectedPlant = { key, ...p };
    window.gxSelectedPlant = selectedPlant;
    document.body.classList.remove('gx-network-selecting');
    document.body.classList.toggle('gx-plant-offline', p.status === 'offline');
    renderPlantNetwork();
    applyPlantProfile(true);
    window.gxEquipment?.logEvent(`${p.city} · ${p.site} selected (${statusLabel(p.status)} simulated network state)`);
    renderLifecycle();
    renderCostAnalysis();
  }

  function showPlantMap() {
    selectedPlant = null;
    window.gxSelectedPlant = null;
    document.body.classList.add('gx-network-selecting');
    document.body.classList.remove('gx-plant-offline');
    renderPlantNetwork();
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  }

  function applyPlantProfile(immediate = false) {
    if (!selectedPlant || !window.stpModel) return;
    const m = window.stpModel;
    const scenarioKey = $('loadScenario')?.value || 'normal';
    const base = window.gxShowcase?.profiles?.[scenarioKey] || { inflow: 84, outflow: 79, do: 2.5, turb: 1 };
    const f = immediate ? .82 : .35;
    const offlineFactor = selectedPlant.status === 'offline' ? .58 : selectedPlant.status === 'maintenance' ? .82 : 1;
    const targetIn = base.inflow * selectedPlant.flowScale * offlineFactor;
    const targetOut = base.outflow * selectedPlant.flowScale * offlineFactor;
    m.inflow += (targetIn - m.inflow) * f;
    m.outflow += (targetOut - m.outflow) * f;
    m.turb += ((base.turb + selectedPlant.qualityBias) - m.turb) * .2;
    m.do += ((base.do - selectedPlant.qualityBias * .35) - m.do) * .2;
    const set = (id, value) => { if ($(id)) $(id).textContent = value; };
    set('kIn', fmt(m.inflow, 1)); set('kOut', fmt(m.outflow, 1)); set('kDo', fmt(m.do, 2)); set('kTu', fmt(m.turb, 2));
  }

  function installPreventiveDialog() {
    if ($('gxPreventiveDialog')) return;
    const dialog = document.createElement('div');
    dialog.id = 'gxPreventiveDialog';
    dialog.className = 'gx-preventive-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'gxPreventiveTitle');
    dialog.innerHTML = '<div class="gx-preventive-card"><div class="gx-preventive-head"><div><h3 id="gxPreventiveTitle">Preventive measures</h3><p id="gxPreventiveSubtitle"></p></div><button class="gx-close-dialog" type="button" aria-label="Close preventive measures">×</button></div><div class="gx-preventive-body" id="gxPreventiveBody"></div></div>';
    document.body.appendChild(dialog);
    document.addEventListener('click', event => {
      const button = event.target.closest('[data-preventive-equipment]');
      if (button) openPreventive(button.dataset.preventiveEquipment);
      if (event.target.closest('.gx-ai-skip')) showAllAiSuggestions();
      if (event.target.closest('.gx-close-dialog') || event.target === dialog) closePreventive();
    });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && dialog.classList.contains('open')) closePreventive(); });
  }

  function aiMeasures(key, guide) {
    const asset = (window.gxEquipment?.getSnapshot() || []).find(item => item.key === key);
    const state = asset?.effective || 'warning';
    const scenario = $('loadScenario')?.selectedOptions?.[0]?.textContent || 'Normal plant load';
    return {
      state,
      context: `${state === 'error' ? 'Failure' : state === 'warning' ? 'Warning' : state === 'off' ? 'Stopped' : 'Abnormal condition'} · ${scenario}`,
      points: [
        `<strong>Stabilize the process:</strong> ${guide.immediate[0]}`,
        `<strong>Protect people and equipment:</strong> ${guide.immediate[1]}`,
        `<strong>Verify the probable cause:</strong> ${guide.checks[0]} ${guide.checks[1]}`,
        `<strong>Controlled recovery:</strong> ${guide.restart}`
      ]
    };
  }

  function showAllAiSuggestions() {
    aiSuggestionToken += 1;
    const list = $('gxAiSuggestionList');
    if (!list || !activeAiSuggestions.length) return;
    $('gxAiThinking')?.setAttribute('hidden', '');
    document.querySelector('.gx-ai-skip')?.setAttribute('hidden', '');
    list.innerHTML = activeAiSuggestions.map((item, index) => `<li class="complete"><span class="gx-ai-number">${index + 1}</span><span>${item}</span></li>`).join('');
  }

  function animateAiSuggestions(key, guide) {
    const host = $('gxAiSuggestions');
    if (!host) return;
    const suggestion = aiMeasures(key, guide);
    activeAiSuggestions = suggestion.points;
    const token = ++aiSuggestionToken;
    host.innerHTML = `<div class="gx-ai-head"><div class="gx-ai-identity"><span class="gx-ai-mark">AI</span><div><h4>AI-suggested preventive measures</h4><p>Generated from the active simulated alarm, process condition and equipment response rules.</p></div></div><span class="gx-ai-state ${suggestion.state}">${suggestion.context}</span></div><div class="gx-ai-generation"><div id="gxAiThinking" class="gx-ai-thinking"><span></span><span></span><span></span><em>Reviewing equipment condition</em></div><button type="button" class="gx-ai-skip">Show all</button></div><ol id="gxAiSuggestionList" class="gx-ai-suggestion-list" aria-live="polite"></ol><div class="gx-ai-advisory">AI guidance is advisory. A qualified operator must validate the recommendation against the plant SOP, OEM manual and actual field condition.</div>`;

    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      showAllAiSuggestions();
      return;
    }

    const list = $('gxAiSuggestionList');
    const thinking = $('gxAiThinking');
    const addPoint = index => {
      if (token !== aiSuggestionToken || !list || index >= suggestion.points.length) {
        if (index >= suggestion.points.length) {
          thinking?.setAttribute('hidden', '');
          document.querySelector('.gx-ai-skip')?.setAttribute('hidden', '');
        }
        return;
      }
      thinking?.removeAttribute('hidden');
      const item = document.createElement('li');
      item.innerHTML = `<span class="gx-ai-number">${index + 1}</span><span class="gx-ai-typed"></span><i class="gx-ai-cursor" aria-hidden="true"></i>`;
      list.appendChild(item);
      const target = item.querySelector('.gx-ai-typed');
      const scratch = document.createElement('div');
      scratch.innerHTML = suggestion.points[index];
      const plain = scratch.textContent || '';
      let position = 0;
      const typeNext = () => {
        if (token !== aiSuggestionToken) return;
        position = Math.min(plain.length, position + 3);
        target.textContent = plain.slice(0, position);
        if (position < plain.length) {
          setTimeout(typeNext, 12);
        } else {
          target.innerHTML = suggestion.points[index];
          item.classList.add('complete');
          item.querySelector('.gx-ai-cursor')?.remove();
          setTimeout(() => addPoint(index + 1), 180);
        }
      };
      typeNext();
    };
    setTimeout(() => addPoint(0), 520);
  }

  function openPreventive(key) {
    const guide = preventive[key] || preventive.blw;
    $('gxPreventiveTitle').textContent = `${guide.tag} · AI-suggested preventive measures`;
    $('gxPreventiveSubtitle').textContent = guide.name;
    $('gxPreventiveBody').innerHTML = `<div class="gx-safety-banner"><strong>Safety first</strong><span>These are demonstration recommendations, not operating authority. Follow the plant SOP, permit-to-work, lockout/tagout requirements and OEM instructions. A qualified operator must confirm every field action.</span></div><section id="gxAiSuggestions" class="gx-ai-panel" aria-label="AI-suggested preventive measures"></section><div class="gx-action-divider"><span>Supporting response playbook</span></div><div class="gx-action-columns"><section class="gx-action-block"><h4>Immediate containment</h4><ol>${guide.immediate.map(item => `<li>${item}</li>`).join('')}</ol></section><section class="gx-action-block"><h4>Inspection checklist</h4><ul>${guide.checks.map(item => `<li>${item}</li>`).join('')}</ul></section></div><div class="gx-restart-criteria"><strong>Return-to-service criteria:</strong> ${guide.restart}</div>`;
    $('gxPreventiveDialog').classList.add('open');
    document.body.style.overflow = 'hidden';
    document.querySelector('.gx-close-dialog')?.focus();
    animateAiSuggestions(key, guide);
  }

  function closePreventive() {
    aiSuggestionToken += 1;
    $('gxPreventiveDialog')?.classList.remove('open');
    document.body.style.overflow = '';
  }

  function installMaintenanceExpansion() {
    const nav = document.querySelector('.nav-btn[data-page="energy"] span:last-child');
    if (nav) nav.textContent = 'Asset Maintenance';
    const page = $('page-energy');
    const heading = page?.querySelector('.page-heading');
    if (!page || !heading) return;
    const h2 = heading.querySelector('h2'); if (h2) h2.textContent = 'Asset Maintenance';
    const eyebrow = heading.querySelector('.eyebrow'); if (eyebrow) eyebrow.textContent = 'STP OPERATIONS / ASSET HEALTH';
    const desc = heading.querySelector('.section-subtitle p'); if (desc) desc.textContent = 'Condition-based maintenance, abnormal-energy detection and remaining-life estimates for every process asset.';
    if ($('gxAssetLifecycle')) return;
    const panel = document.createElement('article');
    panel.id = 'gxAssetLifecycle';
    panel.className = 'gx-lifecycle-panel';
    panel.innerHTML = '<div class="gx-lifecycle-head"><div><h3>Complete machinery lifecycle register</h3><p>Remaining useful life responds to operating state, power/current, vibration, torque, temperature and process stress.</p></div><div class="gx-lifecycle-controls"><button class="gx-life-filter active" data-life-filter="all" type="button">All assets</button><button class="gx-life-filter" data-life-filter="attention" type="button">Attention</button><button class="gx-life-filter" data-life-filter="critical" type="button">Critical</button></div></div><div class="gx-life-summary" id="gxLifeSummary"></div><div class="gx-asset-table" id="gxAssetTable"></div>';
    page.appendChild(panel);
    panel.addEventListener('click', event => {
      const filter = event.target.closest('[data-life-filter]');
      if (!filter) return;
      lifecycleFilter = filter.dataset.lifeFilter;
      panel.querySelectorAll('.gx-life-filter').forEach(button => button.classList.toggle('active', button === filter));
      renderLifecycle();
    });
    renderLifecycle();
  }

  function assetHealth(asset, index) {
    const [key, tag, name, designLife, age, signalName] = asset;
    const m = window.stpModel || {};
    const state = (window.gxEquipment?.getSnapshot() || []).find(item => item.key === key)?.effective || 'on';
    const fault = state === 'error' ? 38 : state === 'warning' ? 19 : state === 'off' ? 10 : 0;
    const wave = Math.sin((Number(m.t || 0) + index * 17) / 25);
    let stress = 0, signal = 'Normal', action = 'Routine inspection';
    if (key === 'scr') { const amps = 8.2 + Number(m.inflow || 0) * .035 + fault * .09; signal = `${amps.toFixed(1)} A`; stress = Math.max(0, amps - 12) * 2; action = stress > 5 ? 'Inspect rake and debris load' : 'Lubricate chain and inspect teeth'; }
    if (key === 'eq') { const vibration = 2.0 + fault * .08 + wave * .18; signal = `${vibration.toFixed(1)} mm/s`; stress = Math.max(0, vibration - 3) * 8; action = stress > 5 ? 'Check alignment and gearbox' : 'Oil analysis at next service'; }
    if (key === 'aer') { const efficiency = clamp(92 - Math.max(0, 2.1 - Number(m.do || 0)) * 18 - fault * .3, 42, 98); signal = `${efficiency.toFixed(0)}%`; stress = 95 - efficiency; action = efficiency < 75 ? 'Clean diffusers; verify air split' : 'Inspect diffuser pressure trend'; }
    if (key === 'blw') { const kw = 18 + Number(m.inflow || 0) * .11 + fault * .15; signal = `${kw.toFixed(1)} kW`; stress = Math.max(0, kw - 30) * 1.6; action = stress > 6 || state === 'error' ? 'Check inlet restriction, bearings and motor load' : 'Trend specific power and vibration'; }
    if (key === 'clr') { const torque = 45 + Number(m.turb || 0) * 7 + fault * .7; signal = `${torque.toFixed(0)}% torque`; stress = Math.max(0, torque - 65) * .8; action = torque > 72 ? 'Inspect scraper obstruction' : 'Verify torque switch monthly'; }
    if (key === 'mmf') { signal = `${fmt(m.filterDp, 2)} bar`; stress = Math.max(0, Number(m.filterDp || 0) - .45) * 42; action = Number(m.filterDp || 0) > .68 ? 'Backwash and inspect media' : 'Verify DP transmitter'; }
    if (key === 'dos') { const current = 2.1 + fault * .04 + Math.max(0, .45 - Number(m.chlorine || 0)) * 3; signal = `${current.toFixed(1)} A`; stress = Math.max(0, current - 2.8) * 12; action = stress > 5 ? 'Inspect diaphragm/check valves' : 'Calibrate stroke feedback'; }
    if (key === 'cl') { const drift = Math.abs(Number(m.chlorine || .6) - .62) * 25 + fault * .1; signal = `${drift.toFixed(1)}% drift`; stress = Math.max(0, drift - 3) * 1.8; action = drift > 5 ? 'Calibrate residual analyzer' : 'Clean analyzer flow cell'; }
    if (key === 'twt') { const variance = Math.abs(Number(m.storage || 78) - 78); signal = `${variance.toFixed(1)}% dev.`; stress = Math.max(0, variance - 8) * .5; action = variance > 15 ? 'Verify level transmitter/valves' : 'Inspect overflow and vent'; }
    if (key === 'ras') { const vib = 2.3 + Math.max(0, 12 - Number(m.ras || 0)) * .13 + fault * .07; signal = `${vib.toFixed(1)} mm/s`; stress = Math.max(0, vib - 3.5) * 8; action = vib > 4.5 ? 'Inspect impeller and alignment' : 'Check seal and bearing trend'; }
    if (key === 'was') { const torque = 61 + (window.gxShowcase?.derived?.was || 2) * 4 + fault * .7; signal = `${clamp(torque, 40, 100).toFixed(0)}% torque`; stress = Math.max(0, torque - 75) * 1.2; action = torque > 82 ? 'Inspect stator and discharge blockage' : 'Check dry-run protection'; }
    const agePenalty = age / designLife * 17;
    const health = clamp(Math.round(97 - fault - stress - agePenalty), 28, 98);
    const remaining = clamp(designLife * Math.pow(health / 100, 1.45) - age * .28, .2, designLife);
    const lifePercent = clamp(remaining / designLife * 100, 3, 100);
    const risk = health < 58 || remaining < .8 ? 'critical' : health < 78 || remaining < 2 ? 'attention' : 'healthy';
    return { key, tag, name, designLife, age, signalName, signal, action, health, remaining, lifePercent, risk, state };
  }

  function renderLifecycle() {
    if (!$('gxAssetTable')) return;
    const records = assets.map(assetHealth);
    const shown = records.filter(item => lifecycleFilter === 'all' || (lifecycleFilter === 'attention' && item.risk !== 'healthy') || (lifecycleFilter === 'critical' && item.risk === 'critical'));
    const healthy = records.filter(item => item.risk === 'healthy').length;
    const attention = records.filter(item => item.risk === 'attention').length;
    const critical = records.filter(item => item.risk === 'critical').length;
    const planned = records.filter(item => item.remaining < 1.5).reduce((sum, item) => sum + (item.designLife * 1.4 + 2) * 100000, 0);
    $('gxLifeSummary').innerHTML = [['Healthy assets', healthy], ['Attention required', attention], ['Critical risk', critical], ['12-month planned CapEx', money(planned)]].map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join('');
    const rows = shown.map(item => {
      const cls = item.risk === 'critical' ? 'bad' : item.risk === 'attention' ? 'warn' : '';
      return `<div class="gx-asset-row"><div class="gx-asset-name"><strong>${item.tag} · ${item.name}</strong><small>${item.state.toUpperCase()} · design life ${item.designLife} years · installed age ${item.age} years</small></div><span class="gx-health-ring ${cls}">${item.health}%</span><div class="gx-life-copy"><span>${item.remaining.toFixed(1)} years</span><div class="gx-life-bar ${cls}"><i style="width:${item.lifePercent.toFixed(0)}%"></i></div><small>${item.lifePercent.toFixed(0)}% of modeled life remaining</small></div><span class="gx-asset-signal">${item.signal}</span><div class="gx-asset-action"><strong>${item.action}</strong>${item.signalName} is included in the condition score.</div></div>`;
    }).join('') || '<div class="gx-map-note">No assets currently match this filter.</div>';
    $('gxAssetTable').innerHTML = `<div class="gx-asset-row head"><span>Machinery</span><span>Health</span><span>Remaining useful life</span><span>Live indicator</span><span>Recommended maintenance</span></div>${rows}`;
  }

  function installCostPage() {
    const stack = document.querySelector('.page-stack');
    const navList = document.querySelector('.nav-list');
    if (!stack || !navList || $('page-cost')) return;
    const nav = document.createElement('button');
    nav.className = 'nav-btn'; nav.type = 'button'; nav.dataset.page = 'cost';
    nav.innerHTML = '<span class="nav-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h10M7 9h10M10 5c4 0 5 5 0 6H7l8 8" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span>Cost &amp; Profit</span>';
    navList.appendChild(nav);
    const page = document.createElement('section');
    page.className = 'stp-page'; page.dataset.page = 'cost'; page.id = 'page-cost';
    page.innerHTML = '<div class="page-heading"><div class="title-row"><div class="page-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h10M7 9h10M10 5c4 0 5 5 0 6H7l8 8"/></svg></div><div class="section-subtitle"><div class="eyebrow">STP MANAGEMENT / FINANCIAL PERFORMANCE</div><h2>Cost & Profit Analysis</h2><p>Dynamic operating cost, revenue, gross profit, net profit, energy expense and forward projections.</p></div></div><span class="live-label"><span class="led"></span> MANAGEMENT SIMULATION</span></div><article class="gx-cost-panel"><div class="gx-cost-toolbar"><div><h3 id="gxCostPlant">Plant profit model</h3><p>Management view of treatment economics, service recovery, resource income and operating profit.</p></div><div class="gx-range-buttons"><button class="gx-range-btn active" data-finance-range="7" type="button">7D</button><button class="gx-range-btn" data-finance-range="14" type="button">14D</button><button class="gx-range-btn" data-finance-range="30" type="button">30D</button></div></div><div class="gx-cost-kpis" id="gxCostKpis"></div><div class="gx-cost-grid"><section class="gx-finance-chart"><h4>Daily operating cost, revenue and net profit</h4><svg id="gxFinanceSvg" viewBox="0 0 920 265" preserveAspectRatio="none" role="img" aria-label="Daily STP cost revenue and profit trend"><g id="gxFinanceGrid"></g><polyline id="gxCostLine" class="gx-fin-cost"/><polyline id="gxRevenueLine" class="gx-fin-revenue"/><polyline id="gxMarginLine" class="gx-fin-margin"/></svg><div class="gx-fin-legend"><span><i style="background:#c23b49"></i>Operating cost</span><span><i style="background:#1aa383"></i>Total revenue</span><span><i style="background:#1769aa"></i>Net profit</span></div></section><aside class="gx-breakdown-card"><h4>Latest daily cost and revenue</h4><div id="gxCostBreakdown"></div></aside></div><div class="gx-management-grid"><section class="gx-usage-card"><h4>Daily resource and treatment usage</h4><div class="gx-usage-grid" id="gxUsageGrid"></div></section><section class="gx-projection-card"><h4>Profit projection</h4><div class="gx-projection-list" id="gxProjectionList"></div></section></div><div class="gx-finance-note">Simulated management model. Revenue combines a treatment-service recovery value, treated-water reuse/sales, avoided freshwater purchase and energy/resource recovery. Actual tariffs, contracts, chemical prices, labor, sludge disposal and compliance costs must be configured from the plant ERP and utility bills.</div></article>';
    stack.appendChild(page);
    document.querySelectorAll('.nav-btn:not([data-page="cost"])').forEach(button => button.addEventListener('click', () => page.classList.remove('active')));
    nav.addEventListener('click', () => {
      document.querySelectorAll('.stp-page').forEach(section => section.classList.toggle('active', section === page));
      document.querySelectorAll('.nav-btn').forEach(button => { const active = button === nav; button.classList.toggle('active', active); button.setAttribute('aria-current', active ? 'page' : 'false'); });
      history.replaceState(null, '', '#cost');
      renderCostAnalysis();
    });
    page.addEventListener('click', event => {
      const button = event.target.closest('[data-finance-range]');
      if (!button) return;
      financeRange = Number(button.dataset.financeRange);
      page.querySelectorAll('.gx-range-btn').forEach(item => item.classList.toggle('active', item === button));
      renderCostAnalysis();
    });
    if (location.hash === '#cost') nav.click();
  }

  function seeded(seed) {
    let value = seed >>> 0;
    return () => { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; };
  }

  function financeSeries(days) {
    const plant = selectedPlant || { key: 'ahmedabad', ...plants.ahmedabad };
    const seedBase = Array.from(plant.key).reduce((sum, char) => sum + char.charCodeAt(0) * 17, days * 911);
    const random = seeded(seedBase);
    return Array.from({ length: days }, (_, index) => {
      const weekend = (index + 2) % 7 >= 5 ? .95 : 1;
      const statusFactor = plant.status === 'offline' && index === days - 1 ? .08 : plant.status === 'maintenance' ? .78 : 1;
      const utilization = clamp((.72 + Math.sin(index / 3.1) * .055 + (random() - .5) * .045) * weekend * statusFactor, .05, .93);
      const treated = plant.capacity * 1000 * utilization;
      const intensity = .29 + (255 - plant.capacity) / 255 * .055 + (random() - .5) * .012;
      const energy = treated * intensity;
      const electricity = energy * 8.15;
      const chemicals = treated * (.42 + random() * .09);
      const sludge = treated * (.29 + random() * .08);
      const labor = 42000 + plant.capacity * 315;
      const maintenance = treated * (.20 + random() * .08);
      const compliance = 16000 + plant.capacity * 125;
      const cost = electricity + chemicals + sludge + labor + maintenance + compliance;
      const serviceIncome = treated * (2.35 + random() * .18);
      const waterIncome = treated * plant.reuse * (5.4 + random() * .45);
      const avoidedWater = treated * .14 * 3.2;
      const recovery = treated * (.20 + random() * .08);
      const revenue = serviceIncome + waterIncome + avoidedWater + recovery;
      const directCost = electricity + chemicals + sludge + labor;
      const grossProfit = revenue - directCost;
      const profit = revenue - cost;
      return { treated, energy, electricity, chemicals, sludge, labor, maintenance, compliance, cost, serviceIncome, waterIncome, avoidedWater, recovery, revenue, grossProfit, profit, utilization };
    });
  }

  function renderCostAnalysis() {
    if (!$('gxCostKpis')) return;
    const plant = selectedPlant || { key: 'ahmedabad', ...plants.ahmedabad };
    const series = financeSeries(financeRange);
    const latest = series.at(-1);
    const total = key => series.reduce((sum, day) => sum + day[key], 0);
    const avg = key => total(key) / series.length;
    const recovery = avg('revenue') / Math.max(1, avg('cost')) * 100;
    const profitMargin = avg('profit') / Math.max(1, avg('revenue')) * 100;
    $('gxCostPlant').textContent = `${plant.city} · ${plant.site} profit model`;
    const kpis = [['Average daily cost', money(avg('cost')), ''], ['Average daily revenue', money(avg('revenue')), 'good'], ['Gross daily profit', money(avg('grossProfit')), avg('grossProfit') >= 0 ? 'good' : 'bad'], ['Net daily profit', money(avg('profit')), avg('profit') >= 0 ? 'good' : 'bad'], ['Net profit margin', `${profitMargin.toFixed(1)}%`, profitMargin >= 0 ? 'good' : 'bad'], [`${financeRange}-day total profit`, money(total('profit')), total('profit') >= 0 ? 'good' : 'bad']];
    $('gxCostKpis').innerHTML = kpis.map(([label, value, cls]) => `<div class="gx-cost-kpi"><span>${label}</span><strong class="${cls}">${value}</strong></div>`).join('');
    const values = series.flatMap(day => [day.cost, day.revenue, day.profit]);
    const min = Math.min(...values), max = Math.max(...values), span = Math.max(1, max - min);
    const points = key => series.map((day, index) => `${(index / Math.max(1, series.length - 1) * 920).toFixed(1)},${(244 - (day[key] - min) / span * 210).toFixed(1)}`).join(' ');
    $('gxCostLine').setAttribute('points', points('cost')); $('gxRevenueLine').setAttribute('points', points('revenue')); $('gxMarginLine').setAttribute('points', points('profit'));
    let grid = '';
    for (let i = 0; i < 5; i++) { const y = 34 + i * 52.5; grid += `<line class="gx-fin-grid" x1="0" y1="${y}" x2="920" y2="${y}"/><text x="4" y="${y - 4}" fill="var(--muted)" font-size="8">${money(max - span * i / 4)}</text>`; }
    $('gxFinanceGrid').innerHTML = grid;
    const costs = [['Electricity', latest.electricity], ['Treatment chemicals', latest.chemicals], ['Sludge handling', latest.sludge], ['Labor & operations', latest.labor], ['Maintenance provision', latest.maintenance], ['Laboratory & compliance', latest.compliance]];
    const costMax = Math.max(...costs.map(item => item[1]));
    const income = [['Treatment service recovery', latest.serviceIncome], ['Treated-water sales', latest.waterIncome], ['Avoided freshwater cost', latest.avoidedWater], ['Energy/resource recovery', latest.recovery]];
    const incomeMax = Math.max(...income.map(item => item[1]));
    $('gxCostBreakdown').innerHTML = costs.map(([label, value]) => `<div class="gx-breakdown-row"><span>${label}</span><div class="gx-breakdown-bar"><i style="width:${value / costMax * 100}%"></i></div><strong>${money(value)}</strong></div>`).join('') + '<div class="gx-breakdown-divider">Revenue and value recovery</div>' + income.map(([label, value]) => `<div class="gx-breakdown-row revenue"><span>${label}</span><div class="gx-breakdown-bar"><i style="width:${value / incomeMax * 100}%"></i></div><strong>${money(value)}</strong></div>`).join('') + `<div class="gx-profit-total"><span>Net daily profit</span><strong>${money(latest.profit)}</strong></div>`;
    const sludgeTonnes = latest.treated * .00022;
    const chemicalsLitres = latest.treated * .028;
    $('gxUsageGrid').innerHTML = [['Treated wastewater', `${Math.round(latest.treated).toLocaleString()} m³`], ['Grid electricity', `${Math.round(latest.energy).toLocaleString()} kWh`], ['Energy intensity', `${(latest.energy / Math.max(1, latest.treated)).toFixed(2)} kWh/m³`], ['Treatment chemical', `${Math.round(chemicalsLitres).toLocaleString()} L`], ['Wet sludge handled', `${sludgeTonnes.toFixed(1)} t`], ['Water reuse volume', `${Math.round(latest.treated * plant.reuse).toLocaleString()} m³`]].map(([label, value]) => `<div class="gx-usage-item"><span>${label}</span><strong>${value}</strong></div>`).join('');
    const projectedCost = avg('cost') * 30, projectedRevenue = avg('revenue') * 30, projectedEnergy = avg('energy') * 30;
    $('gxProjectionList').innerHTML = [['30-day operating cost', money(projectedCost)], ['30-day total revenue', money(projectedRevenue)], ['30-day gross profit', money(avg('grossProfit') * 30)], ['30-day net profit', money(projectedRevenue - projectedCost)], ['Projected net profit margin', `${((projectedRevenue - projectedCost) / Math.max(1, projectedRevenue) * 100).toFixed(1)}%`], ['30-day grid energy', `${Math.round(projectedEnergy / 1000).toLocaleString()} MWh`], ['Electricity tariff assumption', '₹8.15 / kWh'], ['Representative utilization', `${(avg('utilization') * 100).toFixed(0)}% of ${plant.capacity} MLD`]].map(([label, value]) => `<div><span>${label}</span><strong>${value}</strong></div>`).join('');
  }

  installPlantNetwork();
  installPreventiveDialog();
  installMaintenanceExpansion();
  installCostPage();
  setInterval(() => { applyPlantProfile(false); renderLifecycle(); if ($('page-cost')?.classList.contains('active')) renderCostAnalysis(); }, 2000);
})();

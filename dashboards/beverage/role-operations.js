(function(){
  "use strict";

  var $ = function(id){ return document.getElementById(id); };
  var plantDefinitions = [
    {key:"delhi",city:"Delhi NCR",lines:4},
    {key:"mumbai",city:"Mumbai",lines:3},
    {key:"bengaluru",city:"Bengaluru",lines:3},
    {key:"chennai",city:"Chennai",lines:3},
    {key:"kolkata",city:"Kolkata",lines:2}
  ];
  var shifts = [
    {key:"A",label:"Shift A",time:"07:00–15:00"},
    {key:"B",label:"Shift B",time:"15:00–23:00"},
    {key:"C",label:"Shift C",time:"23:00–07:00"}
  ];
  var duties = [
    "Line Leader",
    "Blow Moulder & Filler Operator",
    "Labelling & Packaging Operator",
    "Quality / Checkmat Technician"
  ];
  var machines = [
    {key:"mix",tag:"MX-101",name:"Beverage mixer"},
    {key:"blow",tag:"BM-201",name:"Stretch blow moulder"},
    {key:"fill",tag:"FL-301",name:"PET filler / capper"},
    {key:"inspect",tag:"IN-401",name:"Fill & closure inspector"},
    {key:"label",tag:"LB-501",name:"Rotary labeller"},
    {key:"convey",tag:"CV-601",name:"Container conveyor"},
    {key:"pack",tag:"PK-701",name:"Shrink / tray packer"},
    {key:"pallet",tag:"PL-801",name:"Palletiser"},
    {key:"cip",tag:"CIP-901",name:"Cleaning-in-place"}
  ];
  var roleProfiles = {
    manager:{label:"Plant Manager / Admin",scope:"Full plant operations and configuration",pages:["network","overview","equipment","quality","trends","alarms","maintenance","cost","workforce"]},
    production:{label:"Production Head",scope:"Throughput, OEE, quality, downtime and operator reports",pages:["network","overview","equipment","quality","trends","alarms","workforce"]},
    plant:{label:"Plant Head",scope:"Plant-wide operational, maintenance and financial visibility",pages:["network","overview","equipment","quality","trends","alarms","maintenance","cost","workforce"]},
    operator:{label:"Line Operator",scope:"Assigned line operation, quality, alarms and downtime reporting",pages:["overview","equipment","quality","alarms","workforce"]},
    headOffice:{label:"Head Office",scope:"Network performance, cross-plant trends and financial roll-up",pages:["network","trends","cost","workforce"]}
  };
  var firstNames = ["Aarav","Meera","Kabir","Aditi","Rohan","Ishita","Farhan","Ananya","Dev","Kavita","Arjun","Nisha","Rahul","Tara","Imran","Divya","Kunal","Pooja","Vikram","Sana","Aditya","Gauri","Manav","Priya","Zoya","Harish","Neeraj","Riya","Sanjay","Lakshmi","Akash","Tanvi","Mohit","Bhavna","Varun","Jatin"];
  var lastNames = ["Sharma","Nair","Khan","Reddy","Mehta","Iyer","Patel","Das","Rao","Banerjee","Singh","Pillai","Gupta","Verma","Naidu","Joshi","Shah","Yadav","Kulkarni","Chatterjee"];
  var role = localStorage.getItem("gxBeverageRole") || "manager";
  var roster = buildRoster();
  var reports = loadReports();
  var patchQueued = false;
  var pendingAlarmContext = null;

  function escapeHtml(value){
    return String(value == null ? "" : value).replace(/[&<>"']/g,function(char){ return {"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[char]; });
  }

  function buildRoster(){
    var result = [], index = 0;
    plantDefinitions.forEach(function(plant){
      for(var line=1; line<=plant.lines; line++){
        shifts.forEach(function(shift){
          duties.forEach(function(duty, dutyIndex){
            var name = firstNames[index % firstNames.length] + " " + lastNames[index % lastNames.length];
            result.push({
              id:"OP-" + String(index + 1).padStart(3,"0"),
              name:name,
              plant:plant.key,
              city:plant.city,
              line:line,
              shift:shift.key,
              shiftLabel:shift.label,
              time:shift.time,
              duty:duty,
              relief:dutyIndex === 0 ? "Shift handover & permits" : "Area ownership"
            });
            index += 1;
          });
        });
      }
    });
    return result;
  }

  function seedReports(){
    var reasons=[
      {machine:"BM-201",reason:"Preform wall-thickness variation",description:"Hourly sample showed uneven shoulder distribution on the first-off bottles after a preform lot change.",action:"Segregated affected output, checked heater-zone balance and approved a fresh first-off sample.",duration:16,status:"Closed"},
      {machine:"FL-301",reason:"Filler valve underfill trend",description:"Checkweigher readings drifted below the lower action limit on two consecutive sample sets.",action:"Held the line, inspected the valve seat and verified fill mass against calibrated check weights.",duration:23,status:"Restored"},
      {machine:"IN-401",reason:"Reject confirmation sensor mismatch",description:"Reject command count did not match the confirmed reject-bin pulses during the challenge test.",action:"Cleared the reject chute, cleaned the photoeye and passed ten consecutive challenge bottles.",duration:12,status:"Monitoring"},
      {machine:"LB-501",reason:"Label registration drift",description:"Label position moved outside the recipe tolerance following a reel splice.",action:"Re-threaded the web, reset registration and released three approved sample bottles.",duration:9,status:"Closed"},
      {machine:"PK-701",reason:"Shrink bundle seal weakness",description:"Sample bundles showed an inconsistent longitudinal seal at the current tunnel speed.",action:"Checked film tracking and seal temperature, then verified ten consecutive bundles.",duration:19,status:"Restored"},
      {machine:"CV-601",reason:"Transfer accumulation at packer infeed",description:"Bottle spacing increased at the downstream photoeye and reduced stable packer feed.",action:"Removed a guide-rail obstruction and confirmed buffer recovery at reduced speed.",duration:8,status:"Closed"},
      {machine:"MX-101",reason:"Brix sample outside recipe band",description:"In-process refractometer sample was above the recipe upper warning threshold.",action:"Rechecked the sample, corrected syrup-water ratio under the approved recipe and retested.",duration:21,status:"Escalated"},
      {machine:"PL-801",reason:"Pallet layer confirmation timeout",description:"Layer completion was not confirmed before the configured sequence timeout.",action:"Verified pallet presence and layer pattern, then completed a supervised recovery cycle.",duration:14,status:"Closed"}
    ];
    var result=[],n=0,now=Date.now();
    plantDefinitions.forEach(function(plant){for(var line=1;line<=plant.lines;line++){for(var j=0;j<2;j++){
      var sample=reasons[(n*3+j*2)%reasons.length],person=roster.filter(function(x){return x.plant===plant.key&&x.line===line&&x.shift===(j?"B":"A")&&x.duty===(sample.machine==="IN-401"?"Quality / Checkmat Technician":"Line Leader");})[0]||roster.filter(function(x){return x.plant===plant.key&&x.line===line;})[j];
      var minutes=(n*73+j*137+39),created=new Date(now-minutes*60000).toISOString();
      result.push({id:"DR-"+String(1200+n*2+j),created:created,plant:plant.key,city:plant.city,line:line,shift:j?"B":"A",operator:person.name,machine:sample.machine,reason:sample.reason,duration:sample.duration+(n%4),description:sample.description,action:sample.action,status:sample.status,product:"Pepsi 750 ml PET",batch:"IN-11-30-Pepsi",quantityAffected:180+(n*137)%1900,quantityRejected:12+(n*19)%86,rootCause:"Process variation identified during routine operator checks; affected product held for quality review.",verification:"Post-adjustment sample checked against the active recipe and release criteria."});
    } n++;}});return result;
  }

  function loadReports(){
    try{
      var saved = JSON.parse(localStorage.getItem("gxBeverageDowntimeReportsV2") || "null");
      if(Array.isArray(saved) && saved.length){
        var defaults=seedReports();
        defaults.forEach(function(item){var count=saved.filter(function(old){return old.plant===item.plant&&old.line===item.line;}).length;if(count<2&&!saved.some(function(old){return old.id===item.id;}))saved.push(item);});
        localStorage.setItem("gxBeverageDowntimeReportsV2",JSON.stringify(saved));return saved;
      }
    }catch(error){}
    var seeded = seedReports();
    localStorage.setItem("gxBeverageDowntimeReportsV2",JSON.stringify(seeded));
    return seeded;
  }

  function saveReports(){ localStorage.setItem("gxBeverageDowntimeReportsV2",JSON.stringify(reports)); }

  function currentShift(){
    var hour = new Date().getHours();
    return hour >= 7 && hour < 15 ? shifts[0] : hour >= 15 && hour < 23 ? shifts[1] : shifts[2];
  }

  function shiftForTimestamp(value){
    var date = new Date(value || Date.now()), hour = date.getHours();
    return hour >= 7 && hour < 15 ? shifts[0] : hour >= 15 && hour < 23 ? shifts[1] : shifts[2];
  }

  function dutyForMachine(machineTag){
    if(/^(BM|FL)-/.test(machineTag)) return "Blow Moulder & Filler Operator";
    if(/^(LB|CV|PK|PL)-/.test(machineTag)) return "Labelling & Packaging Operator";
    if(/^IN-/.test(machineTag)) return "Quality / Checkmat Technician";
    return "Line Leader";
  }

  function operatorAtFault(plantKey,line,value,machineTag){
    var shift = shiftForTimestamp(value), duty = dutyForMachine(machineTag);
    return roster.filter(function(person){ return person.plant === plantKey && person.line === line && person.shift === shift.key && person.duty === duty; })[0] || roster.filter(function(person){ return person.plant === plantKey && person.line === line && person.shift === shift.key; })[0];
  }

  function linkedReportFor(context){
    var targetTime = new Date(context.errorAt).getTime();
    return reports.filter(function(report){
      var exactCorrelation = report.faultCode === context.errorCode && report.faultAt === context.errorAt;
      var reportTime = new Date(report.faultAt || report.created).getTime();
      var legacyTimeMatch = !report.faultCode && Math.abs(reportTime-targetTime) <= 15*60000;
      return report.plant === context.plant && report.line === 1 && report.machine === context.machineTag && (exactCorrelation || legacyTimeMatch);
    }).sort(function(a,b){ return Math.abs(new Date(a.faultAt || a.created)-targetTime)-Math.abs(new Date(b.faultAt || b.created)-targetTime); })[0] || null;
  }

  function createTimelineHistoryReport(context,operator){
    var existing=linkedReportFor(context);
    if(existing) return existing;
    var plant=plantByKey(context.plant),shift=shiftForTimestamp(context.errorAt);
    var report={
      id:"DR-"+String(2000+reports.length),
      created:context.errorAt,
      faultAt:context.errorAt,
      faultCode:context.errorCode,
      machineKey:context.machineKey,
      plant:context.plant,
      city:plant.city,
      line:1,
      shift:shift.key,
      operator:operator.name,
      machine:context.machineTag,
      reason:context.errorLabel,
      duration:10,
      description:context.errorMeaning,
      action:context.planned?"Approved planned work completed, release checks recorded and equipment returned through the controlled start-up sequence.":context.recordKind==="minor"?"Operator verified the transient condition, monitored buffer recovery and released the controlled hold after the process returned to its normal band.":"Fault acknowledged, affected equipment inspected and controlled restart recorded for the historical timeline event.",
      status:"Closed"
    };
    reports.unshift(report);
    saveReports();
    return report;
  }

  function currentPlantKey(){
    var name = $("plantName") ? $("plantName").textContent.toLowerCase() : "";
    var found = plantDefinitions.filter(function(plant){ return name.indexOf(plant.city.toLowerCase().split(" ")[0]) >= 0; })[0];
    return found ? found.key : "delhi";
  }

  function plantByKey(key){ return plantDefinitions.filter(function(plant){ return plant.key === key; })[0] || plantDefinitions[0]; }

  function currentOperator(){
    var shift = currentShift().key, plant = currentPlantKey();
    return roster.filter(function(person){ return person.plant === plant && person.line === 1 && person.shift === shift && person.duty === "Line Leader"; })[0] || roster[0];
  }

  function activePage(){
    var active = document.querySelector(".nav-btn.active[data-page]");
    return active ? active.dataset.page : "network";
  }

  function roleContext(){
    var profile = roleProfiles[role], operator = currentOperator();
    if(role === "operator") return profile.label + "|" + profile.scope + "|" + operator.name + " · Line 01 · " + operator.shiftLabel + " " + operator.time;
    return profile.label + "|" + profile.scope + "|" + plantByKey(currentPlantKey()).city + " · Role-based demonstration view";
  }

  function renderRoleBar(){
    var host = $("roleContextBar");
    if(!host) return;
    var signature = roleContext();
    if(host.dataset.signature === signature) return;
    host.dataset.signature = signature;
    var pieces = signature.split("|");
    host.innerHTML = '<div class="role-context-copy"><strong>' + escapeHtml(pieces[0]) + ' dashboard</strong><small>' + escapeHtml(pieces[1]) + '</small></div><div class="role-context-meta"><span class="role-badge">USER VIEW · ' + escapeHtml(pieces[0].toUpperCase()) + '</span><span class="scope-chip">' + escapeHtml(pieces[2]) + '</span></div>';
  }

  function ensurePlant(callbackPage){
    var plantBar = $("plantBar");
    if(plantBar && !plantBar.classList.contains("hidden")){
      var direct = document.querySelector('.nav-btn[data-page="' + callbackPage + '"]');
      if(direct) direct.click();
      return;
    }
    var plantButton = document.querySelector('.plant-card[data-plant="delhi"],button[data-plant="delhi"]');
    if(plantButton){
      plantButton.click();
      setTimeout(function(){
        var destination = document.querySelector('.nav-btn[data-page="' + callbackPage + '"]');
        if(destination) destination.click();
      },60);
    }
  }

  function applyRole(){
    var profile = roleProfiles[role] || roleProfiles.manager;
    localStorage.setItem("gxBeverageRole",role);
    if($("roleSelect")) $("roleSelect").value = role;
    document.body.dataset.userRole = role;
    document.querySelectorAll(".nav-btn[data-page]").forEach(function(button){
      button.classList.toggle("role-hidden",profile.pages.indexOf(button.dataset.page) < 0);
    });
    var page = activePage();
    if(profile.pages.indexOf(page) < 0){
      var preferred = role === "operator" ? "overview" : profile.pages[0];
      if(preferred === "network"){
        var network = document.querySelector('.nav-btn[data-page="network"]');
        if(network) network.click();
      }else ensurePlant(preferred);
    }
    renderRoleBar();
    if(activePage() === "workforce") renderWorkforce();
  }

  function statusForCard(card){
    var chip = card.querySelector(".state-chip");
    var mode = $("modeSelect") ? $("modeSelect").value : "normal";
    if(chip){
      if(chip.classList.contains("execute")) return "working";
      if(chip.classList.contains("held")) return "planned";
      if(/IDLE/.test(chip.textContent)) return "planned";
      if((mode === "changeover" || mode === "cip") && chip.classList.contains("stopped")) return "planned";
      return "stopped";
    }
    var text = card.textContent.toUpperCase();
    if(/ABORT|FAULT|ERROR|STOPPED/.test(text)) return "stopped";
    if(/HELD|PLANNED|CHANGEOVER|CIP/.test(text)) return "planned";
    return "working";
  }

  function decorateMachines(){ /* Machine artwork already carries the single in-frame status lamp. */ }

  function alarmContextFromHost(host){
    return {
      machineKey:host.dataset.machineKey,
      machineTag:host.dataset.machineTag,
      errorCode:host.dataset.errorCode,
      errorLabel:host.dataset.errorLabel,
      errorMeaning:host.dataset.errorMeaning,
      errorAt:host.dataset.errorAt,
      plant:host.dataset.plant || currentPlantKey(),
      historical:host.dataset.historical === "true",
      planned:host.dataset.planned === "true",
      recordKind:host.dataset.recordKind || (host.dataset.planned === "true" ? "planned" : "fault")
    };
  }

  function decorateAlarmCorrelation(){
    var host = $("operatorCorrelation");
    if(!host) return;
    var context = alarmContextFromHost(host), operator = operatorAtFault(context.plant,1,context.errorAt,context.machineTag), report = linkedReportFor(context);
    if(!report && context.historical && operator) report=createTimelineHistoryReport(context,operator);
    var signature = [context.errorCode,context.errorAt,report?report.id:"none",role].join("|");
    if(host.dataset.signature === signature) return;
    host.dataset.signature = signature;
    var minor=context.recordKind==="minor",operatorHeading=context.planned?"OPERATOR ASSIGNED AT STOP TIME":minor?"OPERATOR AT MINOR STOP":"OPERATOR AT FAULT TIME",reportHeading=context.planned?"CONNECTED PLANNED-STOP REPORT":minor?"CONNECTED MINOR-STOP REPORT":"CONNECTED OPERATOR REPORT",observationLabel=context.planned?"Scheduled reason":minor?"Stop trigger":"Observation";
    var operatorHtml = operator ? '<section class="correlation-card operator-card"><span>' + operatorHeading + '</span><strong>' + escapeHtml(operator.name) + '</strong><small>' + escapeHtml(operator.id) + ' · Line 01 · ' + escapeHtml(operator.shiftLabel) + ' ' + escapeHtml(operator.time) + '</small><p>' + escapeHtml(operator.duty) + ' · assigned owner for ' + escapeHtml(context.machineTag) + '</p></section>' : '<section class="correlation-card"><span>' + operatorHeading + '</span><strong>Assignment unavailable</strong></section>';
    var reportHtml = report ? '<section class="correlation-card linked-report-card"><span>' + reportHeading + '</span><strong>' + escapeHtml(report.id) + ' · ' + escapeHtml(report.status) + '</strong><small>' + new Date(report.created).toLocaleString("en-IN",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}) + ' · submitted by ' + escapeHtml(report.operator) + '</small><p><b>' + observationLabel + ':</b> ' + escapeHtml(report.description) + '</p><p><b>Action:</b> ' + escapeHtml(report.action) + '</p></section>' : '<section class="correlation-card unlinked-report-card"><span>' + reportHeading + '</span><strong>No report linked to ' + escapeHtml(context.errorCode) + ' yet</strong><small>The assigned operator can create a report tied to this exact machine and timestamp.</small><button class="action-btn primary create-linked-report" type="button">Create and link operator report</button></section>';
    host.innerHTML = operatorHtml + reportHtml;
  }

  function lineSpeed(){
    var candidates = Array.prototype.slice.call(document.querySelectorAll(".kpi"));
    var speedCard = candidates.filter(function(card){ return /line speed/i.test(card.textContent); })[0];
    var value = speedCard ? parseFloat((speedCard.querySelector("strong") || speedCard).textContent.replace(/,/g,"")) : NaN;
    return isFinite(value) && value > 0 ? value : 43800;
  }

  function elapsedShiftHours(){
    var hour = new Date().getHours(), minute = new Date().getMinutes(), decimal = hour + minute / 60;
    if(decimal < 7) decimal += 24;
    var start = decimal < 15 ? 7 : decimal < 23 ? 15 : 23;
    return Math.max(.2,decimal - start);
  }

  function number(value){ return Math.max(0,Math.round(value)).toLocaleString("en-IN"); }

  function renderYieldPanel(){
    var host = $("overviewHost");
    if(!host || !host.children.length || !document.body.contains(host)) return;
    var existing = $("yieldPanel");
    var speed = lineSpeed(), hours = elapsedShiftHours(), pulse = Math.sin(Date.now()/43000) * .08;
    var preforms = speed * hours;
    var blowRate = 1.08 + pulse, fillerRate = .54 + pulse * .45, inspectionRate = .31 + pulse * .25, packRate = .18 + pulse * .18;
    var blown = preforms * (1-blowRate/100), filled = blown * (1-fillerRate/100), accepted = filled * (1-inspectionRate/100), packed = accepted * (1-packRate/100);
    var yieldRate = packed/preforms*100;
    var signature = [Math.round(preforms/100),blowRate.toFixed(2),fillerRate.toFixed(2),inspectionRate.toFixed(2)].join("|");
    if(existing && existing.dataset.signature === signature) return;
    var html = '<article id="yieldPanel" data-signature="' + signature + '" class="panel yield-panel"><div class="panel-head"><div><h3>Blow moulder → filler completion & rejection</h3><p>Shift-to-date material balance from preform infeed through accepted packed bottles.</p></div><div class="machine-dot-legend"><span><i class="machine-state-dot working"></i>Working</span><span><i class="machine-state-dot stopped"></i>Not working</span><span><i class="machine-state-dot planned"></i>Planned stop</span></div></div><div class="yield-summary"><div class="yield-kpi"><span>Preforms fed</span><strong>' + number(preforms) + '</strong><small>Shift-to-date input</small></div><div class="yield-kpi good"><span>Good packed bottles</span><strong>' + number(packed) + '</strong><small>Released line output</small></div><div class="yield-kpi bad"><span>Total rejected</span><strong>' + number(preforms-packed) + '</strong><small>' + (100-yieldRate).toFixed(2) + '% cumulative loss</small></div><div class="yield-kpi good"><span>Completion / yield</span><strong>' + yieldRate.toFixed(2) + '%</strong><small>Preform-to-pack conversion</small></div></div><div class="yield-flow">' +
      yieldStage("Preform infeed",preforms,0,100) +
      yieldStage("Blown bottles",blown,blowRate,blown/preforms*100) +
      yieldStage("Filler / capper",filled,fillerRate,filled/preforms*100) +
      yieldStage("Inspection accepted",accepted,inspectionRate,accepted/preforms*100) +
      yieldStage("Packed output",packed,packRate,packed/preforms*100) +
      '</div></article>';
    if(existing) existing.outerHTML = html;
    else{
      var anchor = host.querySelector(".overview-layout") || host.lastElementChild;
      if(anchor) anchor.insertAdjacentHTML("beforebegin",html); else host.insertAdjacentHTML("beforeend",html);
    }
  }

  function yieldStage(label,count,reject,percentage){
    return '<div class="yield-stage"><span>' + label + '</span><strong>' + number(count) + '</strong><small>' + (reject ? reject.toFixed(2) + '% rejected at stage' : 'Material balance start') + '</small><div class="yield-bar"><i style="width:' + Math.max(3,Math.min(100,percentage)) + '%"></i></div></div>';
  }

  function reportOptions(){
    return machines.map(function(machine){ return '<option value="' + machine.tag + '">' + machine.tag + ' · ' + machine.name + '</option>'; }).join("");
  }

  function createReportDialog(){
    if($("downtimeDialog")) return;
    var dialog = document.createElement("div");
    dialog.id = "downtimeDialog";
    dialog.className = "report-dialog";
    dialog.setAttribute("role","dialog");
    dialog.setAttribute("aria-modal","true");
    dialog.setAttribute("aria-labelledby","downtimeTitle");
    dialog.innerHTML = '<article class="report-dialog-card"><header class="report-dialog-head"><div><span class="kicker">OPERATOR / LINE DOWNTIME RECORD</span><h3 id="downtimeTitle">Create line-down report</h3><p>Record the first-out condition, production loss and restart action for management review.</p></div><button class="report-close" type="button" aria-label="Close report">×</button></header><form id="downtimeForm" class="downtime-form"><p class="form-note">The report is timestamped against the signed-in operator, selected plant, line and shift. Required fields must be completed before submission.</p><div class="form-grid"><label class="form-field"><span>Plant</span><input id="reportPlant" readonly></label><label class="form-field"><span>Line</span><select id="reportLine" required></select></label><label class="form-field"><span>Machine</span><select id="reportMachine" required>' + reportOptions() + '</select></label><label class="form-field"><span>Reason code</span><select id="reportReason" required><option>Mechanical fault</option><option>Electrical / controls fault</option><option>Material starvation</option><option>Quality hold</option><option>Safety interlock</option><option>Planned changeover</option><option>Planned maintenance</option><option>Utility interruption</option></select></label><label class="form-field"><span>Stop time</span><input id="reportTime" type="datetime-local" required></label><label class="form-field"><span>Downtime (minutes)</span><input id="reportDuration" type="number" min="1" max="480" value="10" required></label><label class="form-field full"><span>What happened?</span><textarea id="reportDescription" required placeholder="Describe the first-out fault and observable line condition."></textarea></label><label class="form-field full"><span>Action taken</span><textarea id="reportAction" required placeholder="Record isolation, inspection, correction and restart checks."></textarea></label><label class="form-field"><span>Restart status</span><select id="reportStatus"><option>Restored</option><option>Monitoring</option><option>Open</option><option>Escalated</option></select></label></div><div class="form-actions"><button class="secondary-btn report-cancel" type="button">Cancel</button><button class="action-btn primary" type="submit">Submit downtime report</button></div></form></article>';
    document.body.appendChild(dialog);
    dialog.addEventListener("click",function(event){ if(event.target === dialog || event.target.closest(".report-close,.report-cancel")) closeReportDialog(); });
    $("downtimeForm").addEventListener("submit",submitReport);
  }

  function localDateTimeValue(value){
    var date = new Date(value || Date.now());
    return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);
  }

  function openReportDialog(context){
    createReportDialog();
    pendingAlarmContext = context || pendingAlarmContext;
    var plant = plantByKey(currentPlantKey()), operator = currentOperator(), now = localDateTimeValue(pendingAlarmContext ? pendingAlarmContext.errorAt : Date.now());
    $("reportPlant").value = plant.city;
    $("reportLine").innerHTML = Array.from({length:plant.lines},function(_,index){ return '<option value="' + (index+1) + '">Line ' + String(index+1).padStart(2,"0") + '</option>'; }).join("");
    $("reportLine").value = String(operator.line);
    $("reportTime").value = now;
    if(pendingAlarmContext){
      $("reportMachine").value = pendingAlarmContext.machineTag;
      $("reportDescription").value = pendingAlarmContext.errorCode + " · " + pendingAlarmContext.errorLabel + ": " + pendingAlarmContext.errorMeaning;
    }
    $("downtimeDialog").classList.add("open");
    document.body.style.overflow = "hidden";
    $("reportMachine").focus();
  }

  function closeReportDialog(){
    if($("downtimeDialog")) $("downtimeDialog").classList.remove("open");
    document.body.style.overflow = "";
  }

  function submitReport(event){
    event.preventDefault();
    var plant = plantByKey(currentPlantKey()), machineTag = $("reportMachine").value;
    var operator = (pendingAlarmContext ? operatorAtFault(plant.key,Number($("reportLine").value),pendingAlarmContext.errorAt,machineTag) : currentOperator()) || currentOperator();
    var machine = machines.filter(function(item){return item.tag === machineTag;})[0];
    var report = {
      id:"DR-" + String(1043 + reports.length),
      created:new Date($("reportTime").value).toISOString(),
      plant:plant.key,
      city:plant.city,
      line:Number($("reportLine").value),
      shift:currentShift().key,
      operator:operator.name,
      machine:machineTag,
      reason:$("reportReason").value + " · " + (machine ? machine.name : machineTag),
      duration:Number($("reportDuration").value),
      description:$("reportDescription").value.trim(),
      product:document.querySelector("#productSelect")?.value||"Current line SKU",batch:"IN-"+new Date().toISOString().slice(2,10).replace(/-/g,"")+"-L"+String($("reportLine").value).padStart(2,"0"),quantityAffected:0,quantityRejected:0,rootCause:$("reportDescription").value.trim(),verification:$("reportAction").value.trim(),
      action:$("reportAction").value.trim(),
      status:$("reportStatus").value
    };
    if(pendingAlarmContext){
      report.faultCode = pendingAlarmContext.errorCode;
      report.faultAt = pendingAlarmContext.errorAt;
      report.machineKey = pendingAlarmContext.machineKey;
    }
    reports.unshift(report);
    saveReports();
    closeReportDialog();
    event.target.reset();
    pendingAlarmContext = null;
    renderWorkforce();
  }

  function renderWorkforce(){
    var host = $("workforceHost");
    if(!host) return;
    var plantKey = role === "operator" ? currentPlantKey() : (host.dataset.plantFilter || currentPlantKey());
    var plant = plantByKey(plantKey), line = Number(host.dataset.lineFilter || 1), shiftKey = host.dataset.shiftFilter || "all";
    line = Math.max(1,Math.min(plant.lines,line));
    var people = roster.filter(function(person){ return person.plant === plant.key && person.line === line && (shiftKey === "all" || person.shift === shiftKey); });
    var visibleReports = reports.filter(function(report){
      if(role === "headOffice") return true;
      return report.plant === plant.key && (role !== "operator" || report.line === 1);
    }).slice(0,12);
    var operatorsOnLine = roster.filter(function(person){return person.plant===plant.key&&person.line===line;}).length;
    var openReports = visibleReports.filter(function(report){return /Open|Escalated/.test(report.status);}).length;
    var filters = role === "operator" ? '<div class="scope-chip">Assigned to ' + plant.city + ' · Line 01 · ' + currentShift().label + '</div>' : '<div class="workforce-filters"><label>Plant<select id="workforcePlant">' + plantDefinitions.map(function(item){return '<option value="'+item.key+'" '+(item.key===plant.key?'selected':'')+'>'+item.city+'</option>';}).join("") + '</select></label><label>Line<select id="workforceLine">' + Array.from({length:plant.lines},function(_,index){return '<option value="'+(index+1)+'" '+(index+1===line?'selected':'')+'>Line '+String(index+1).padStart(2,"0")+'</option>';}).join("") + '</select></label><label>Shift<select id="workforceShift"><option value="all">All shifts</option>' + shifts.map(function(item){return '<option value="'+item.key+'" '+(item.key===shiftKey?'selected':'')+'>'+item.label+' · '+item.time+'</option>';}).join("") + '</select></label></div>';
    var operatorCallout = role === "operator" ? '<section class="operator-callout"><strong>Line stopped or constrained?</strong><p>Submit a timestamped downtime report for plant management. Include the first-out condition, production impact and the action used to restore or escalate the line.</p><button id="newDowntimeReport" class="action-btn primary" type="button">Create line-down report</button></section>' : '';
    var rosterRows = people.map(function(person){return '<div class="roster-row"><span class="shift-chip">'+person.shift+'</span><div><strong>'+escapeHtml(person.name)+'</strong><small>'+person.id+'</small></div><div><strong>Line '+String(person.line).padStart(2,"0")+'</strong><small>'+person.time+'</small></div><div><strong>'+escapeHtml(person.duty)+'</strong><small>'+escapeHtml(person.relief)+'</small></div><span class="duty-status">On duty</span></div>';}).join("");
    var reportRows = visibleReports.length ? visibleReports.map(function(report){var date=new Date(report.created);return '<details class="report-record"><summary class="report-row"><time>'+date.toLocaleDateString("en-IN",{day:"2-digit",month:"short"})+'<br>'+date.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"})+'</time><div><strong>'+report.id+'</strong><small>'+report.city+' · L'+String(report.line).padStart(2,"0")+'</small></div><div><strong>'+(report.faultCode?'<span class="fault-code">'+escapeHtml(report.faultCode)+'</span> · ':'')+escapeHtml(report.machine)+' · '+escapeHtml(report.reason)+'</strong><small>'+escapeHtml(report.operator)+' · '+escapeHtml(report.description)+'</small></div><div><strong>'+report.duration+' min</strong><small>'+escapeHtml(report.action)+'</small></div><span class="report-status status-'+(/Escalated/i.test(report.status)?'escalated':/Restored/i.test(report.status)?'restored':/Closed/i.test(report.status)?'closed':/Monitoring/i.test(report.status)?'monitoring':'open')+'">'+escapeHtml(report.status)+'</span></summary><div class="report-detail"><div><span>Batch / SKU</span><strong>'+escapeHtml(report.batch||'Batch not recorded')+' · '+escapeHtml(report.product||'Product not recorded')+'</strong></div><div><span>Output impact</span><strong>'+Number(report.quantityAffected||0).toLocaleString()+' affected · '+Number(report.quantityRejected||0).toLocaleString()+' rejected bottles</strong></div><div><span>Root cause / observation</span><p>'+escapeHtml(report.rootCause||report.description)+'</p></div><div><span>Corrective action and verification</span><p>'+escapeHtml(report.action)+'</p><small>'+escapeHtml(report.verification||'Operator follow-up recorded in report.')+'</small></div></div></details>';}).join("") : '<div class="report-empty">No downtime reports match this view.</div>';
    host.innerHTML = '<div class="page-heading"><div><span class="kicker">WORKFORCE / SHIFT ACCOUNTABILITY</span><h2>Operators & downtime reports</h2><p>Four named operators per line across three shifts, with defined duties and operator-created downtime records available to authorized leaders.</p></div><span class="demo-chip"><i></i>'+roster.length+' UNIQUE OPERATORS</span></div>' + operatorCallout + '<div class="workforce-toolbar">'+filters+'<span class="scope-chip">3 shifts · 4 operators per line</span></div><div class="workforce-summary"><article class="workforce-stat"><span>Operators on selected line</span><strong>'+operatorsOnLine+'</strong></article><article class="workforce-stat"><span>Current shift</span><strong>'+currentShift().key+'</strong></article><article class="workforce-stat"><span>Visible downtime reports</span><strong>'+visibleReports.length+'</strong></article><article class="workforce-stat"><span>Open / escalated</span><strong>'+openReports+'</strong></article></div><div class="workforce-grid"><article class="panel roster-panel"><div class="panel-head"><div><h3>'+plant.city+' · Line '+String(line).padStart(2,"0")+' duty roster</h3><p>Every person is uniquely assigned to one plant, line, shift and primary duty.</p></div></div><div class="roster-table"><div class="roster-row header"><span>Shift</span><span>Operator</span><span>Assignment</span><span>Primary duty</span><span>Status</span></div>'+rosterRows+'</div></article><article class="panel reports-panel"><div class="panel-head"><div><h3>Operator-generated line reports</h3><p>Read-only for leadership roles; operators create records for their assigned line.</p></div></div><div class="report-table"><div class="report-row header"><span>Time</span><span>Report</span><span>Condition</span><span>Impact/action</span><span>Status</span></div>'+reportRows+'</div></article></div>';
    host.dataset.plantFilter = plant.key;
    host.dataset.lineFilter = String(line);
    host.dataset.shiftFilter = shiftKey;
    bindWorkforceFilters();
  }

  function bindWorkforceFilters(){
    var host = $("workforceHost");
    if($("workforcePlant")) $("workforcePlant").addEventListener("change",function(){host.dataset.plantFilter=this.value;host.dataset.lineFilter="1";renderWorkforce();});
    if($("workforceLine")) $("workforceLine").addEventListener("change",function(){host.dataset.lineFilter=this.value;renderWorkforce();});
    if($("workforceShift")) $("workforceShift").addEventListener("change",function(){host.dataset.shiftFilter=this.value;renderWorkforce();});
    if($("newDowntimeReport")) $("newDowntimeReport").addEventListener("click",openReportDialog);
  }

  function patchDashboard(){
    patchQueued = false;
    renderRoleBar();
    decorateMachines();
    decorateAlarmCorrelation();
    if(activePage() === "overview") renderYieldPanel();
    if(activePage() === "workforce" && !$("workforceHost").children.length) renderWorkforce();
  }

  function schedulePatch(){
    if(patchQueued) return;
    patchQueued = true;
    requestAnimationFrame(patchDashboard);
  }

  function install(){
    if($("roleSelect")){
      $("roleSelect").value = role;
      $("roleSelect").addEventListener("change",function(){ role = this.value; applyRole(); });
    }
    document.addEventListener("click",function(event){
      var reportSummary=event.target.closest(".report-record > summary.report-row");
      if(reportSummary){
        event.preventDefault();
        var record=reportSummary.closest(".report-record"),modal=document.getElementById("reportDetailModal");
        if(!modal){modal=document.createElement("div");modal.id="reportDetailModal";modal.className="report-detail-modal";modal.setAttribute("role","dialog");modal.setAttribute("aria-modal","true");document.body.appendChild(modal);}
        var title=record.querySelector("summary div:nth-child(2) strong");
        modal.innerHTML='<article class="report-detail-window"><header><div><span>OPERATOR-GENERATED REPORT</span><h3>'+escapeHtml(title?title.textContent:"Line report")+'</h3></div><button type="button" class="report-detail-close" aria-label="Close report">×</button></header>'+record.querySelector(".report-detail").outerHTML+'</article>';
        modal.classList.add("open");document.body.style.overflow="hidden";return;
      }
      if(event.target.closest(".report-detail-close")||event.target.id==="reportDetailModal"){
        var reportModal=document.getElementById("reportDetailModal");if(reportModal)reportModal.classList.remove("open");document.body.style.overflow="";return;
      }
      var nav = event.target.closest(".nav-btn[data-page]");
      if(nav && nav.dataset.page === "workforce") setTimeout(function(){
        if(activePage() !== "workforce") ensurePlant("workforce");
        else renderWorkforce();
      },0);
      var linkedReport = event.target.closest(".create-linked-report");
      if(linkedReport){
        var correlationHost = $("operatorCorrelation");
        if(!correlationHost) return;
        var context = alarmContextFromHost(correlationHost);
        pendingAlarmContext = context;
        if(role !== "operator"){
          role = "operator";
          applyRole();
        }
        var workforceButton = document.querySelector('.nav-btn[data-page="workforce"]');
        if(workforceButton) workforceButton.click();
        setTimeout(function(){ openReportDialog(context); },90);
      }
    });
    document.addEventListener("keydown",function(event){ if(event.key === "Escape"){if($("downtimeDialog") && $("downtimeDialog").classList.contains("open")) closeReportDialog();var reportModal=$("reportDetailModal");if(reportModal&&reportModal.classList.contains("open")){reportModal.classList.remove("open");document.body.style.overflow="";}} });
    var observer = new MutationObserver(schedulePatch);
    observer.observe(document.querySelector("main") || document.body,{childList:true,subtree:true});
    createReportDialog();
    applyRole();
    schedulePatch();
    setInterval(schedulePatch,1200);
  }

  if(document.readyState === "loading") document.addEventListener("DOMContentLoaded",install); else install();
})();

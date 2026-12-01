(function(){
  "use strict";

  var $ = function(id){ return document.getElementById(id); };
  var clamp = function(value,min,max){ return Math.max(min,Math.min(max,value)); };
  var fmt = function(value,digits){ return Number(value || 0).toFixed(digits == null ? 1 : digits); };
  var money = function(value){
    var sign = value < 0 ? "−" : "";
    var n = Math.abs(value);
    return sign + (n >= 10000000 ? "₹" + (n/10000000).toFixed(2) + "Cr" : "₹" + (n/100000).toFixed(2) + "L");
  };
  var hashString = function(text){
    var h = 2166136261;
    for(var i=0;i<text.length;i++){ h ^= text.charCodeAt(i); h = Math.imul(h,16777619); }
    return h >>> 0;
  };
  var makeRandom = function(seed){
    var x = seed || 123456789;
    return function(){ x ^= x << 13; x ^= x >>> 17; x ^= x << 5; return (x >>> 0) / 4294967296; };
  };

  var sources = {
    vbl: "https://www.varunbeverages.com/our-business/",
    krones: "https://www.krones.com/en/company/press/magazine/reference/first-ergobloc-l-for-the-ivory-coast.php",
    packml: "https://reference.opcfoundation.org/specs/OPC-30050/6"
  };

  var plants = {
    delhi:{rank:1,city:"Delhi NCR",site:"North India Beverage Hub",status:"online",capacity:60000,lines:4,utilization:.88,x:184,y:135,color:"#1671b5",note:"Representative high-volume CSD and water hub"},
    mumbai:{rank:2,city:"Mumbai",site:"West India Beverage Hub",status:"online",capacity:54000,lines:3,utilization:.84,x:123,y:289,color:"#0f8b78",note:"Representative western distribution and production hub"},
    bengaluru:{rank:3,city:"Bengaluru",site:"South Interior Beverage Hub",status:"maintenance",capacity:48000,lines:3,utilization:.73,x:190,y:386,color:"#8a5ec4",note:"One line in planned maintenance simulation"},
    chennai:{rank:4,city:"Chennai",site:"South Coast Beverage Hub",status:"online",capacity:52000,lines:3,utilization:.81,x:228,y:386,color:"#d06a35",note:"Representative PET beverage and water hub"},
    kolkata:{rank:5,city:"Kolkata",site:"East India Beverage Hub",status:"offline",capacity:45000,lines:2,utilization:.62,x:343,y:233,color:"#c23f4c",note:"Intentional communications-offline demonstration"}
  };

  var products = [
    {id:"pepsi750",name:"Pepsi",family:"Carbonated soft drink",size:"750 ml PET",color:"#135db0",image:"assets/products/pepsi-750ml.png",brix:10.6,co2:3.45,temp:4.2,torque:1.35,label:1.2,casePack:12,caseValue:360,preform:23.5},
    {id:"pepsiblack300",name:"Pepsi Black",family:"Zero-sugar CSD",size:"300 ml PET",color:"#202b38",image:"assets/products/pepsi-black-300ml.png",brix:.2,co2:3.35,temp:4.0,torque:1.15,label:1.0,casePack:24,caseValue:520,preform:14.5},
    {id:"dew750",name:"Mountain Dew",family:"Carbonated soft drink",size:"750 ml PET",color:"#62a523",image:"assets/products/mountain-dew-750ml.png",brix:11.4,co2:3.2,temp:4.5,torque:1.35,label:1.2,casePack:12,caseValue:365,preform:23.5},
    {id:"sevenup750",name:"7UP",family:"Carbonated soft drink",size:"750 ml PET",color:"#159b65",image:"assets/products/sevenup-750ml.png",brix:10.3,co2:3.55,temp:4.1,torque:1.35,label:1.2,casePack:12,caseValue:355,preform:23.5},
    {id:"mirinda750",name:"Mirinda Orange",family:"Carbonated soft drink",size:"750 ml PET",color:"#ef7b22",image:"assets/products/mirinda-orange-750ml.png",brix:12.0,co2:3.0,temp:4.4,torque:1.35,label:1.2,casePack:12,caseValue:350,preform:23.5},
    {id:"sting250",name:"Sting",family:"Energy drink",size:"250 ml PET",color:"#d52932",image:"assets/products/sting-250ml.png",brix:12.8,co2:3.0,temp:4.3,torque:1.05,label:.9,casePack:30,caseValue:570,preform:13.2},
    {id:"aquafina1l",name:"Aquafina",family:"Packaged drinking water",size:"1 L PET",color:"#248fd3",image:"assets/products/aquafina-1l.png",brix:0,co2:0,temp:18,torque:1.45,label:1.4,casePack:12,caseValue:255,preform:27},
    {id:"slice600",name:"Tropicana Slice",family:"Fruit pulp beverage",size:"600 ml PET",color:"#f29a22",image:"assets/products/tropicana-slice-600ml.png",brix:14.3,co2:0,temp:20,torque:1.3,label:1.1,casePack:12,caseValue:390,preform:22},
    {id:"gatorade500",name:"Gatorade",family:"Sports drink",size:"500 ml PET",color:"#ee6a26",image:"assets/products/gatorade-500ml.png",brix:6.2,co2:0,temp:18,torque:1.25,label:1.0,casePack:12,caseValue:620,preform:20}
  ];

  var machines = [
    {key:"mix",tag:"MX-101",name:"Beverage mixer",model:"Krones Contiflow",type:"mixer",power:38,life:15,age:4.2,signal:"Brix deviation",good:"PML 06 · EXECUTE"},
    {key:"blow",tag:"BM-201",name:"Stretch blow moulder",model:"Krones Contiform",type:"blower",power:640,life:12,age:3.8,signal:"Blow pressure",good:"PML 06 · EXECUTE"},
    {key:"fill",tag:"FL-301",name:"PET filler / capper",model:"Krones Modulfill VFS",type:"filler",power:130,life:15,age:3.8,signal:"Bowl pressure",good:"PML 06 · EXECUTE"},
    {key:"inspect",tag:"IN-401",name:"Fill & closure inspector",model:"Krones Checkmat FEM-X",type:"inspector",power:12,life:10,age:2.7,signal:"Reject confirmation",good:"PML 06 · EXECUTE"},
    {key:"label",tag:"LB-501",name:"Rotary labeller",model:"Krones Ergomodul / Contiroll",type:"labeller",power:28,life:12,age:3.2,signal:"Label offset",good:"PML 06 · EXECUTE"},
    {key:"convey",tag:"CV-601",name:"Container conveyor",model:"Krones SynCo",type:"conveyor",power:72,life:18,age:5.1,signal:"Accumulation",good:"PML 06 · EXECUTE"},
    {key:"pack",tag:"PK-701",name:"Shrink / tray packer",model:"Krones Variopac Pro FS",type:"packer",power:165,life:14,age:4.5,signal:"Film temperature",good:"PML 06 · EXECUTE"},
    {key:"pallet",tag:"PL-801",name:"Palletiser",model:"Krones Modulpal Pro 2AC",type:"palletizer",power:55,life:16,age:4.8,signal:"Layer confirmation",good:"PML 06 · EXECUTE"},
    {key:"cip",tag:"CIP-901",name:"Cleaning-in-place",model:"Krones VarioClean",type:"cip",power:110,life:18,age:4.0,signal:"Return conductivity",good:"PML 06 · EXECUTE"}
  ];

  var packml = {
    idle:{value:4,label:"IDLE",className:"stopped",factor:.06},
    execute:{value:6,label:"EXECUTE",className:"execute",factor:1},
    held:{value:11,label:"HELD",className:"held",factor:.34},
    stopped:{value:2,label:"STOPPED",className:"stopped",factor:.08},
    aborted:{value:9,label:"ABORTED",className:"aborted",factor:.02}
  };

  var scenarios = [
    {id:"preform",label:"Preform feed starvation",machine:"blow",state:"held",code:"CF-D203",severity:"warning",message:"Contifeed preform buffer below minimum",effect:"Bottle supply reduced; filler speed constrained by wet-end starvation.",suggestions:["Confirm preform hopper level and Contifeed RS roller-sorter permissives.","Inspect the preform rail, elevator and neck-ring path for bridging or a trapped preform.","Hold the blow moulder in PackML Held 11 while maintaining heater standby conditions.","Resume only after stable preform buffer level and five minutes of normal transfer are confirmed."]},
    {id:"stretch",label:"Stretch-rod position deviation",machine:"blow",state:"aborted",code:"CF-D317",severity:"critical",message:"Stretch axis position outside learned window",effect:"Blow moulder aborted; downstream equipment enters controlled starvation.",suggestions:["Apply the machine safe-stop and isolate the affected blow station before inspection.","Check stretch-rod servo feedback, mechanical freedom, coupling and recipe position limits.","Inspect the last accepted bottles for base thickness and material distribution.","Clear the Abort only after the axis completes a supervised reference cycle without deviation."]},
    {id:"bowl",label:"Filler bowl pressure low",machine:"fill",state:"held",code:"MF-D142",severity:"warning",message:"Product bowl pressure below recipe band",effect:"Filling pauses to protect fill-volume consistency and carbonation.",suggestions:["Verify Contiflow delivery pressure and product isolation-valve position.","Compare bowl pressure transmitter with the local reference and inspect for gas breakout.","Check product pump speed, CO₂ pressure and filler supply-path restrictions.","Unhold only after bowl pressure remains inside recipe limits for a validated observation period."]},
    {id:"cap",label:"Cap feed / chute fault",machine:"fill",state:"aborted",code:"MF-D226",severity:"critical",message:"Cap transfer confirmation missing",effect:"Filler/capper aborted to prevent uncapped product discharge.",suggestions:["Stop product infeed and segregate any containers between filler and inspection.","Inspect cap elevator, sorter, chute sensors and capper starwheel for obstruction.","Verify cap presence and closure-torque checks before allowing product release.","Reset only after a dry-cycle confirms continuous cap transfer and no damaged caps."]},
    {id:"reject",label:"Fill-level reject spike",machine:"inspect",state:"held",code:"CK-D071",severity:"warning",message:"Reject rate exceeded quality action limit",effect:"Checkmat holds discharge while the filler and reject mechanism are verified.",suggestions:["Quarantine product since the last verified good inspection sample.","Compare Checkmat fill-height result with calibrated manual measurements.","Inspect filler valve performance, foaming, product temperature and reject confirmation sensor.","Release the hold only when a statistically valid sample meets fill and closure requirements."]},
    {id:"labelweb",label:"Label web break",machine:"label",state:"aborted",code:"EM-D118",severity:"critical",message:"Contiroll label web tension lost",effect:"Labeller aborted; upstream SynCo accumulation rises.",suggestions:["Stop the labeller and secure moving reel, cutter and transfer components.","Remove torn web fragments and inspect reel path, tension rollers and splice condition.","Confirm label recipe, registration sensor and cutter timing before threading new material.","Run a supervised low-speed sample and verify label position before returning to Execute."]},
    {id:"backup",label:"Conveyor accumulation high",machine:"convey",state:"held",code:"SC-D084",severity:"warning",message:"SynCo backup occupancy above control limit",effect:"Upstream machines are speed-matched to available conveyor buffer.",suggestions:["Identify the downstream restriction before increasing any upstream speed setpoint.","Inspect photoeyes, guide rails, transfer plates and dry-lubrication condition.","Confirm the packer and palletiser are accepting product at commanded rate.","Unhold zones sequentially and verify the buffer returns below the target occupancy."]},
    {id:"film",label:"Shrink film temperature deviation",machine:"pack",state:"held",code:"VP-D204",severity:"warning",message:"Shrink tunnel temperature below recipe window",effect:"Packaging output pauses to prevent weak or distorted bundles.",suggestions:["Hold bundles upstream and verify heater-bank status and tunnel airflow.","Compare temperature zones with the recipe and inspect thermocouple plausibility.","Check film grade, film tension, seal bar temperature and conveyor dwell time.","Restart at reduced speed and approve sample packs for seal and shrink integrity."]},
    {id:"layer",label:"Pallet layer not confirmed",machine:"pallet",state:"stopped",code:"MP-D155",severity:"warning",message:"Layer pattern confirmation timeout",effect:"Palletiser is stopped while packed-product accumulation is managed upstream.",suggestions:["Confirm the pallet cell is safe and inspect the layer table for displaced packs.","Check photoeyes, pallet presence, slip-sheet feed and Robobox grouping pattern.","Verify the selected SKU pallet recipe and case dimensions.","Resume in manual supervised mode, complete one correct layer, then return to automatic control."]},
    {id:"cipcond",label:"CIP conductivity not reached",machine:"cip",state:"held",code:"VC-D090",severity:"warning",message:"Return conductivity below caustic-phase target",effect:"Sanitation sequence remains held and production release is blocked.",suggestions:["Verify chemical concentration, dosing valve position and CIP supply temperature.","Inspect return conductivity instrument, sample path and circulation flow.","Extend the validated circulation step only under the approved sanitation recipe.","Release equipment to production only after time, temperature, conductivity and rinse criteria pass."]},
    {id:"cascade",label:"Multi-machine line blockage",machine:"pack",state:"aborted",code:"LN-D500",severity:"critical",message:"Packaging blockage caused cascading upstream holds",effect:"Packer aborted; conveyor, labeller and filler enter coordinated PackML holds.",cascade:["pack","convey","label","fill"],suggestions:["Use first-out fault history to identify the initiating machine rather than resetting the whole line.","Secure the Variopac discharge and remove the physical blockage under lockout/tagout.","Confirm SynCo buffer occupancy and safely drain trapped containers by zone.","Restart from downstream to upstream: palletiser, packer, conveyor, labeller, then filler."]}
  ];

  var stopDiagnostics = {
    mix:{code:"MX-PML-A09",label:"Mixer safety abort",message:"The beverage mixer entered PackML Aborted 9 without a more specific active diagnostic.",effect:"Mixing and product delivery are unavailable until the first-out condition is inspected and safely reset."},
    blow:{code:"BM-PML-A09",label:"Blow moulder safety abort",message:"The stretch blow moulder entered PackML Aborted 9 without a more specific active diagnostic.",effect:"Bottle production has stopped and downstream equipment will enter controlled starvation."},
    fill:{code:"FL-PML-A09",label:"Filler/capper safety abort",message:"The filler/capper entered PackML Aborted 9 without a more specific active diagnostic.",effect:"Filling and capping are unavailable; product between filler and inspection must be controlled."},
    inspect:{code:"IN-PML-S02",label:"Inspection machine stopped",message:"The fill and closure inspector entered PackML Stopped 2 without a more specific active diagnostic.",effect:"Automatic product release is unavailable until inspection and reject confirmation are restored."},
    label:{code:"LB-PML-A09",label:"Labeller safety abort",message:"The rotary labeller entered PackML Aborted 9 without a more specific active diagnostic.",effect:"Label application has stopped and upstream accumulation control is active."},
    convey:{code:"CV-PML-S02",label:"Conveyor stopped",message:"The container conveyor entered PackML Stopped 2 without a more specific active diagnostic.",effect:"Container transfer is unavailable and connected machines are speed-matched or held."},
    pack:{code:"PK-PML-A09",label:"Packer safety abort",message:"The shrink/tray packer entered PackML Aborted 9 without a more specific active diagnostic.",effect:"Finished-bottle packing is stopped and upstream accumulation is being managed."},
    pallet:{code:"PL-PML-S02",label:"Palletiser stopped",message:"The palletiser entered PackML Stopped 2 without a more specific active diagnostic.",effect:"Finished packs cannot be palletised and the packer discharge buffer is constrained."},
    cip:{code:"CIP-PML-S02",label:"CIP sequence stopped",message:"The cleaning-in-place skid entered PackML Stopped 2 without a more specific active diagnostic.",effect:"The sanitation sequence is incomplete and production release remains blocked."}
  };

  var plannedStopDiagnostics = {
    mix:{code:"PM-MX-101",label:"Recipe circuit sanitation",message:"Approved beverage circuit rinse and recipe verification window.",effect:"Mixer and product delivery were intentionally unavailable while sanitation checks and recipe confirmation were completed."},
    blow:{code:"PM-BM-201",label:"Mould and oven inspection",message:"Scheduled mould-change inspection, oven lamp check and stretch-axis verification.",effect:"Bottle production was deliberately paused so the blow-moulder format and heating systems could be inspected safely."},
    fill:{code:"PM-FL-301",label:"Filler sanitation window",message:"Planned filler-bowl, valve and capper sanitation with closure-torque verification.",effect:"Filling and capping were intentionally stopped while the hygienic inspection and release checks were completed."},
    inspect:{code:"PM-IN-401",label:"Inspection calibration",message:"Scheduled Checkmat reference-container and reject-confirmation challenge test.",effect:"Automatic release was paused while calibrated samples verified fill-level, closure and rejection performance."},
    label:{code:"PM-LB-501",label:"Label format change",message:"Planned reel change, cutter inspection and label-registration setup.",effect:"Label application was intentionally stopped to complete the approved material and format change."},
    convey:{code:"PM-CV-601",label:"Conveyor care window",message:"Scheduled guide-rail inspection, transfer-plate cleaning and dry-lubrication check.",effect:"Container transfer was deliberately isolated while conveyor condition and product-contact clearances were inspected."},
    pack:{code:"PM-PK-701",label:"Packaging material change",message:"Planned film-reel change with sealing-jaw and shrink-tunnel inspection.",effect:"Packing output was intentionally paused to change material and approve bundle seal and shrink quality."},
    pallet:{code:"PM-PL-801",label:"Pallet cell service",message:"Scheduled pallet-magazine, slip-sheet and layer-table inspection.",effect:"Palletising was deliberately stopped while cell safety, pallet supply and layer handling were verified."},
    cip:{code:"PM-CIP-901",label:"Validated CIP sanitation",message:"Approved cleaning-in-place cycle for product-contact equipment.",effect:"Production release remained intentionally blocked until time, temperature, conductivity and final-rinse criteria passed."}
  };

  var minorStopDiagnostics = {
    mix:{code:"MS-MX-112",label:"Brix stabilization hold",message:"Mixer output paused briefly while the recipe Brix returned to its control band.",effect:"Product transfer was held without a safety trip; downstream buffer inventory sustained the line during correction."},
    blow:{code:"MS-BM-203",label:"Preform buffer low",message:"Contifeed preform buffer dropped below the normal running threshold.",effect:"Blow-moulder speed was temporarily constrained while preform supply recovered."},
    fill:{code:"MS-FL-142",label:"Bowl pressure correction",message:"Filler bowl pressure moved outside the preferred recipe band.",effect:"Filling paused in a controlled hold to protect fill volume and carbonation consistency."},
    inspect:{code:"MS-IN-071",label:"Quality verification pause",message:"Checkmat reject rate reached the operator verification threshold.",effect:"Discharge was briefly held while reference containers and reject confirmation were checked."},
    label:{code:"MS-LB-052",label:"Label reel low",message:"Active label reel reached the low-material changeover threshold.",effect:"Labelling paused briefly while the operator prepared and spliced the replacement reel."},
    convey:{code:"MS-CV-084",label:"Buffer balancing hold",message:"SynCo accumulation exceeded its preferred operating band.",effect:"Upstream speed was temporarily reduced while downstream buffer occupancy normalized."},
    pack:{code:"MS-PK-204",label:"Film temperature recovery",message:"Shrink-tunnel temperature dipped below the recipe preference band.",effect:"Bundle infeed paused while tunnel temperature recovered, avoiding weak or distorted packs."},
    pallet:{code:"MS-PL-155",label:"Pallet infeed wait",message:"Pallet magazine confirmation was delayed during automatic replenishment.",effect:"Palletising paused while packed-product accumulation was managed upstream."},
    cip:{code:"MS-CIP-090",label:"Conductivity stabilization",message:"CIP return conductivity required additional circulation time to stabilize.",effect:"The sanitation step remained in a controlled hold until the validated process band was restored."}
  };

  var state = {
    plant:null,
    product:products[0],
    mode:"normal",
    page:"network",
    running:true,
    dark:false,
    tick:0,
    random:makeRandom(20261118),
    machineStates:{},
    faults:[],
    events:[],
    acknowledged:{},
    history:{speed:[],power:[],reject:[]},
    timeline:{},
    timelineShiftKey:"",
    telemetry:{speed:0,target:0,oee:0,availability:.94,performance:.93,quality:.992,reject:.8,power:0,brix:10.6,co2:3.45,temp:4.2,torque:1.35,label:1.2,bowl:3.2,blowPressure:35,accumulation:42,filmTemp:168,output:0,good:0,water:0,energy:0},
    financeRange:7,
    financeLedger:[],
    financeKey:"",
    batchStart:Date.now(),
    orderTarget:620000,
    orderGood:0,
    aiToken:0,
    aiPoints:[],
    selectedAlarmMachine:null,
    selectedAlarmAt:null,
    selectedAlarmOverride:null
  };

  machines.forEach(function(m){ state.machineStates[m.key] = m.key === "cip" ? "idle" : "execute"; });

  function currentMachine(key){ return machines.filter(function(m){ return m.key === key; })[0]; }
  function statusLabel(status){ return status === "online" ? "ONLINE" : status === "maintenance" ? "MAINTENANCE" : "OFFLINE"; }
  function productById(id){ return products.filter(function(p){ return p.id === id; })[0] || products[0]; }
  function currentFaultFor(key){ return state.faults.filter(function(f){ return f.machine === key || (f.cascade || []).indexOf(key) >= 0; })[0]; }
  function diagnosticForMachine(key){
    var fault=currentFaultFor(key),machine=currentMachine(key),fallback=stopDiagnostics[key] || stopDiagnostics.convey;
    if(fault) return {code:fault.code,label:fault.label,message:fault.message,effect:fault.effect,severity:fault.severity || "warning",activatedAt:fault.activatedAt || new Date().toISOString(),machine:machine};
    return {code:fallback.code,label:fallback.label,message:fallback.message,effect:fallback.effect,severity:"warning",activatedAt:new Date().toISOString(),machine:machine};
  }
  function timelineDiagnosticForMachine(key,index,activatedAt,kind){
    var liveFault=currentFaultFor(key),machine=currentMachine(key);
    if(kind==="planned"){
      var planned=plannedStopDiagnostics[key] || plannedStopDiagnostics.convey;
      return {code:planned.code,label:planned.label,message:planned.message,effect:planned.effect,severity:"planned",activatedAt:activatedAt,machine:machine,historical:true,kind:"planned"};
    }
    if(kind==="minor"){
      var minor=minorStopDiagnostics[key] || minorStopDiagnostics.convey;
      return {code:minor.code,label:minor.label,message:minor.message,effect:minor.effect,severity:"warning",activatedAt:activatedAt,machine:machine,historical:true,kind:"minor"};
    }
    var known=scenarios.filter(function(item){return item.machine===key && item.severity==="critical";})[0] || scenarios.filter(function(item){return item.machine===key;})[0];
    if(liveFault && index===shiftWindow().index) return {code:liveFault.code,label:liveFault.label,message:liveFault.message,effect:liveFault.effect,severity:liveFault.severity || "critical",activatedAt:liveFault.activatedAt || activatedAt,machine:machine,historical:false,kind:"fault"};
    if(known) return {code:known.code,label:known.label,message:known.message,effect:known.effect,severity:"critical",activatedAt:activatedAt,machine:machine,historical:true,kind:"fault"};
    var fallback=stopDiagnostics[key] || stopDiagnostics.convey;
    return {code:fallback.code,label:fallback.label,message:fallback.message,effect:fallback.effect,severity:"critical",activatedAt:activatedAt,machine:machine,historical:true,kind:"fault"};
  }
  function stateFor(key){ return state.machineStates[key] || "execute"; }
  function stateMarkup(key){
    var value = stateFor(key), meta = packml[value];
    return '<span class="state-chip ' + meta.className + '">PML ' + String(meta.value).padStart(2,"0") + ' · ' + meta.label + '</span>';
  }
  function logEvent(message,severity){
    state.events.unshift({time:new Date(),message:message,severity:severity || "info"});
    state.events = state.events.slice(0,70);
  }

  function installEvents(){
    function showTimelineTooltip(target){
      var tip=$("timelineFaultTooltip");
      if(!tip){
        tip=document.createElement("div");
        tip.id="timelineFaultTooltip";
        tip.className="timeline-fault-tooltip";
        tip.setAttribute("role","tooltip");
        tip.innerHTML='<span></span><strong></strong><small></small><em></em>';
        document.body.appendChild(tip);
      }
      var planned=target.dataset.timelineKind==="planned",minor=target.dataset.timelineKind==="minor";
      tip.classList.toggle("planned",planned);
      tip.classList.toggle("minor",minor);
      tip.querySelector("span").textContent=planned?"PLANNED STOP":minor?"MINOR STOP":"FAULT RECORD";
      tip.querySelector("strong").textContent=target.dataset.tooltipCode+" · "+target.dataset.tooltipLabel;
      tip.querySelector("small").textContent=target.dataset.tooltipMeaning;
      tip.querySelector("em").textContent=planned?"Click to open planned-stop report":minor?"Click to open minor-stop report":"Click to open operator report";
      var rect=target.getBoundingClientRect(),left=Math.min(window.innerWidth-292,Math.max(12,rect.left+rect.width/2-140)),top=rect.top-112;
      if(top<12) top=rect.bottom+12;
      tip.style.left=left+"px";
      tip.style.top=top+"px";
      tip.classList.add("open");
      target.setAttribute("aria-describedby",tip.id);
    }
    function hideTimelineTooltip(target){
      var tip=$("timelineFaultTooltip");
      if(tip) tip.classList.remove("open");
      if(target) target.removeAttribute("aria-describedby");
    }
    document.addEventListener("mouseover",function(event){ var segment=event.target.closest("[data-timeline-alarm]"); if(segment) showTimelineTooltip(segment); });
    document.addEventListener("mouseout",function(event){ var segment=event.target.closest("[data-timeline-alarm]"); if(segment && !segment.contains(event.relatedTarget)) hideTimelineTooltip(segment); });
    document.addEventListener("focusin",function(event){ var segment=event.target.closest("[data-timeline-alarm]"); if(segment) showTimelineTooltip(segment); });
    document.addEventListener("focusout",function(event){ var segment=event.target.closest("[data-timeline-alarm]"); if(segment) hideTimelineTooltip(segment); });
    document.addEventListener("click",function(event){
      var nav = event.target.closest("[data-page]");
      if(nav){ navigate(nav.dataset.page); }
      var plant = event.target.closest("[data-plant]");
      if(plant){ selectPlant(plant.dataset.plant); }
      var machineButton = event.target.closest("[data-machine-state]");
      if(machineButton){ setMachineState(machineButton.dataset.machine,machineButton.dataset.machineState); }
      var timelineAlarm = event.target.closest("[data-timeline-alarm]");
      if(timelineAlarm){
        var timelineKey=timelineAlarm.dataset.timelineAlarm,timelineIndex=Number(timelineAlarm.dataset.timelineIndex),timelineAt=timelineAlarm.dataset.errorAt,timelineKind=timelineAlarm.dataset.timelineKind;
        hideTimelineTooltip(timelineAlarm);
        state.selectedAlarmMachine=timelineKey;
        state.selectedAlarmAt=timelineAt;
        state.selectedAlarmOverride=timelineDiagnosticForMachine(timelineKey,timelineIndex,timelineAt,timelineKind);
        navigate("alarms");
        setTimeout(function(){ var detail=$("selectedAlarmDetail"); if(detail) detail.scrollIntoView({behavior:"smooth",block:"start"}); },40);
      }
      var lineAlarm = event.target.closest("[data-line-alarm]");
      if(lineAlarm){
        state.selectedAlarmMachine = lineAlarm.dataset.lineAlarm;
        state.selectedAlarmAt = diagnosticForMachine(state.selectedAlarmMachine).activatedAt;
        state.selectedAlarmOverride = null;
        navigate("alarms");
        setTimeout(function(){ var detail=$("selectedAlarmDetail"); if(detail) detail.scrollIntoView({behavior:"smooth",block:"start"}); },40);
      }
      var activate = event.target.closest("#activateScenario");
      if(activate){ activateScenario($("scenarioSelect").value); }
      if(event.target.closest("#randomScenario")){ activateScenario(scenarios[Math.floor(state.random()*scenarios.length)].id); }
      if(event.target.closest("#clearFaults")){ clearFaults(); }
      var ack = event.target.closest("[data-ack]");
      if(ack){ state.acknowledged[ack.dataset.ack] = true; logEvent(ack.dataset.ack + " acknowledged by demo operator","info"); renderAlarms(); updateHeader(); }
      var ai = event.target.closest("[data-ai]");
      if(ai){ openAi(ai.dataset.ai); }
      var range = event.target.closest("[data-range]");
      if(range){ state.financeRange = Number(range.dataset.range); renderCost(); }
      if(event.target.closest(".ai-show-all")){ showAllAi(); }
      if(event.target.closest("#closeDialog") || event.target === $("aiDialog")){ closeAi(); }
    });
    document.addEventListener("keydown",function(event){
      if(event.key === "Escape" && $("aiDialog").classList.contains("open")) closeAi();
      var marker = event.target.closest("[data-plant]");
      if(marker && (event.key === "Enter" || event.key === " ")){ event.preventDefault(); selectPlant(marker.dataset.plant); }
    });
    $("themeBtn").addEventListener("click",function(){ state.dark = !state.dark; document.body.classList.toggle("dark",state.dark); $("themeBtn").textContent = state.dark ? "Light mode" : "Dark mode"; renderCurrent(); });
    $("pauseBtn").addEventListener("click",function(){ state.running = !state.running; $("pauseBtn").textContent = state.running ? "Pause" : "Resume"; });
    $("headerAlarms").addEventListener("click",function(){ if(state.plant) navigate("alarms"); });
    $("backToNetwork").addEventListener("click",function(){ navigate("network"); });
    $("productSelect").addEventListener("change",function(){
      state.product = productById(this.value);
      state.batchStart = Date.now();
      state.orderGood = 0;
      state.financeLedger = [];
      state.financeKey = "";
      state.telemetry.brix = state.product.brix;
      state.telemetry.co2 = state.product.co2;
      state.telemetry.temp = state.product.temp;
      state.telemetry.torque = state.product.torque;
      state.telemetry.label = state.product.label;
      state.telemetry.bowl = state.product.co2 > 0 ? 3.25 : 1.7;
      logEvent("SKU recipe loaded: " + state.product.name + " · " + state.product.size,"info");
      renderCurrent();
      updateHeader();
    });
    $("modeSelect").addEventListener("change",function(){ state.mode = this.value; applyMode(); logEvent("Operating condition changed to " + this.options[this.selectedIndex].text,"info"); renderCurrent(); });
  }

  function navigate(page){
    if(page !== "network" && !state.plant) page = "network";
    state.page = page;
    document.querySelectorAll(".page").forEach(function(p){ p.classList.toggle("active",p.id === "page-" + page); });
    document.querySelectorAll(".nav-btn").forEach(function(b){ b.classList.toggle("active",b.dataset.page === page); });
    if(location.hash !== "#" + page) history.replaceState(null,"","#" + page);
    renderCurrent();
    window.scrollTo({top:0,behavior:"smooth"});
  }

  function selectPlant(key){
    if(!plants[key]) return;
    state.plant = Object.assign({key:key},plants[key]);
    state.random = makeRandom(hashString(key + String(Date.now()).slice(0,8)));
    state.faults = [];
    state.acknowledged = {};
    machines.forEach(function(m){ state.machineStates[m.key] = m.key === "cip" ? "idle" : "execute"; });
    state.financeLedger = [];
    state.financeKey = "";
    seedTimeline();
    fillProductSelect();
    $("plantBar").classList.remove("hidden");
    logEvent(state.plant.city + " production hub selected","info");
    applyMode();
    updateHeader();
    navigate("overview");
  }

  function fillProductSelect(){
    $("productSelect").innerHTML = products.map(function(p){ return '<option value="' + p.id + '">' + p.name + ' · ' + p.size + '</option>'; }).join("");
    $("productSelect").value = state.product.id;
  }

  function applyMode(){
    if(state.mode === "cip"){
      machines.forEach(function(m){ state.machineStates[m.key] = m.key === "cip" ? "execute" : "stopped"; });
    }else if(!state.faults.length){
      machines.forEach(function(m){ state.machineStates[m.key] = m.key === "cip" ? "idle" : "execute"; });
    }
  }

  function setMachineState(key,next){
    var machine = currentMachine(key);
    if(!machine || !packml[next]) return;
    state.machineStates[key] = next;
    state.faults = state.faults.filter(function(f){ return f.machine !== key && (f.cascade || []).indexOf(key) < 0; });
    if(next !== "execute"){
      state.faults.push({id:"manual-" + key,machine:key,state:next,code:machine.tag + "-MAN",severity:next === "aborted" ? "critical" : "warning",message:"Operator-selected PackML " + packml[next].label + " state",effect:"Manual demo state applied to " + machine.name + ".",suggestions:genericSuggestions(machine,next)});
    }
    logEvent(machine.tag + " changed to PackML " + packml[next].value + " " + packml[next].label,next === "aborted" ? "critical" : "info");
    renderCurrent(); updateHeader();
  }

  function genericSuggestions(machine,next){
    return [
      "Confirm the first-out stop reason, interlocks and permissives for " + machine.tag + " before any reset.",
      "Inspect the live " + machine.signal.toLowerCase() + " trend and compare it with the last known-good production period.",
      "Follow the Krones equipment manual, plant lockout/tagout procedure and approved product-protection plan.",
      "Return to PackML Execute 6 only after a supervised low-speed trial and quality verification."
    ];
  }

  function activateScenario(id){
    var scenario = scenarios.filter(function(s){ return s.id === id; })[0];
    if(!scenario) return;
    clearFaults(false);
    var affected = scenario.cascade || [scenario.machine];
    affected.forEach(function(key,index){ state.machineStates[key] = index === 0 ? scenario.state : "held"; });
    state.faults = [Object.assign({},scenario,{activatedAt:new Date().toISOString()})];
    state.acknowledged[scenario.code] = false;
    logEvent(scenario.code + " · " + scenario.label + " activated",scenario.severity);
    renderCurrent(); updateHeader();
  }

  function clearFaults(withLog){
    state.faults = [];
    state.acknowledged = {};
    state.selectedAlarmMachine = null;
    state.selectedAlarmAt = null;
    state.selectedAlarmOverride = null;
    machines.forEach(function(m){ state.machineStates[m.key] = state.mode === "cip" ? (m.key === "cip" ? "execute" : "stopped") : (m.key === "cip" ? "idle" : "execute"); });
    if(withLog !== false) logEvent("All manually injected line conditions cleared","info");
    renderCurrent(); updateHeader();
  }

  function machinePowerKw(machine){
    var speedRatio = state.plant ? clamp(state.telemetry.speed/Math.max(1,state.plant.capacity),0,1.08) : 0;
    var machineState = stateFor(machine.key);
    if(machine.key === "cip" && state.mode !== "cip") return 7.5;
    var stateFactor = {execute:1,idle:.06,held:.28,stopped:.08,aborted:.04}[machineState] || .08;
    var throughputFactor = machineState === "execute" ? .18 + .82*speedRatio : .72 + .18*speedRatio;
    var conditionWave = 1 + Math.sin((state.tick + machines.indexOf(machine)*11)/37)*.012;
    return machine.power*stateFactor*throughputFactor*conditionWave;
  }

  function currentMachinePowers(){
    return machines.map(function(machine){ return {machine:machine,kw:machinePowerKw(machine)}; });
  }

  function simulate(){
    if(!state.running || !state.plant) return;
    state.tick += 1;
    var t = state.telemetry, p = state.product, plant = state.plant;
    var modeFactor = {normal:1,peak:1.08,low:.66,changeover:.22,cip:0}[state.mode];
    var networkFactor = plant.status === "offline" ? .48 : plant.status === "maintenance" ? .78 : 1;
    var constraint = 1;
    machines.forEach(function(m){ if(m.key !== "cip") constraint = Math.min(constraint,packml[stateFor(m.key)].factor); });
    var nominal = Math.min(plant.capacity,p.size.indexOf("250") >= 0 ? 60000 : p.size.indexOf("1 L") >= 0 ? 44000 : 52000);
    var target = nominal * modeFactor * networkFactor * constraint;
    t.target = target;
    t.speed += (target - t.speed) * .18 + (state.random()-.5) * Math.max(20,target*.005);
    t.speed = clamp(t.speed,0,plant.capacity*1.08);
    var faultPenalty = state.faults.length ? .65 : 0;
    var rejectTarget = .45 + (state.mode === "peak" ? .28 : 0) + (state.mode === "changeover" ? 1.5 : 0) + faultPenalty;
    t.reject += (rejectTarget - t.reject) * .14 + (state.random()-.5)*.08;
    t.reject = clamp(t.reject,.12,4.8);
    t.availability = clamp(.97 - (state.faults.length ? .08 : 0) - (state.mode === "cip" ? .3 : 0) + (state.random()-.5)*.004,.45,.995);
    t.performance = clamp(t.target ? t.speed / Math.max(1,nominal*modeFactor*networkFactor) : .35,.25,1.03);
    t.quality = clamp(1 - t.reject/100,.90,.999);
    t.oee = t.availability * t.performance * t.quality * 100;
    var machinePowerTotal = currentMachinePowers().reduce(function(sum,item){ return sum+item.kw; },0);
    var sharedUtilities = state.mode === "cip" ? 42 : 58*(.25+.75*t.speed/Math.max(1,nominal));
    var powerTarget = machinePowerTotal + sharedUtilities;
    t.power += (powerTarget - t.power) * .2 + (state.random()-.5)*12;
    t.brix += (p.brix - t.brix)*.16 + (state.random()-.5)*.035;
    t.co2 += (p.co2 - t.co2)*.16 + (state.random()-.5)*.018;
    t.temp += (p.temp - t.temp)*.12 + (state.random()-.5)*.08;
    t.torque += (p.torque - t.torque)*.14 + (state.random()-.5)*.012;
    t.label += (p.label - t.label)*.14 + (state.random()-.5)*.045;
    t.bowl += ((p.co2 > 0 ? 3.25 : 1.7) - t.bowl)*.13 + (state.random()-.5)*.04;
    t.blowPressure += (35 - t.blowPressure)*.12 + (state.random()-.5)*.22;
    t.accumulation += ((state.faults.length ? 68 : 38) - t.accumulation)*.1 + (state.random()-.5)*1.6;
    t.filmTemp += (168 - t.filmTemp)*.1 + (state.random()-.5)*.8;
    var bottles = t.speed/3600;
    var good = bottles*(1-t.reject/100);
    t.output += bottles; t.good += good; t.energy += t.power/3600; t.water += bottles*(p.size.indexOf("1 L")>=0 ? 1.08 : .82)/1000;
    state.orderGood += good;
    pushHistory("speed",t.speed);
    pushHistory("power",t.power);
    pushHistory("reject",t.reject);
    updateHeader();
    if(state.tick % 2 === 0) renderCurrent();
  }

  function pushHistory(key,value){
    state.history[key].push(value);
    if(state.history[key].length > 360) state.history[key].shift();
  }

  function updateHeader(){
    var count = state.faults.length;
    $("headerAlarms").classList.toggle("active",count > 0);
    $("headerAlarms").innerHTML = "<strong>" + count + "</strong><span>" + (count === 1 ? "active alarm" : "active alarms") + "</span>";
    if(state.plant){
      $("headerSubtitle").textContent = state.plant.city + " · " + state.product.name + " " + state.product.size + " · Line 01";
      $("plantName").textContent = state.plant.city + " · " + state.plant.site;
      $("plantMeta").textContent = statusLabel(state.plant.status) + " · " + state.plant.lines + " lines · representative " + state.plant.capacity.toLocaleString() + " bph capacity";
      $("plantDot").className = "plant-dot " + state.plant.status;
    }else{
      $("headerSubtitle").textContent = "Select a plant to open its production line, quality, maintenance and management data.";
    }
  }

  function pageHeading(kicker,title,copy,chip){
    return '<div class="page-heading"><div><span class="kicker">' + kicker + '</span><h2>' + title + '</h2><p>' + copy + '</p></div><span class="demo-chip"><i></i>' + chip + '</span></div>';
  }

  function productBottle(product,className){
    return '<img class="' + className + '" src="' + product.image + '" alt="' + product.name + ' ' + product.size + ' bottle">';
  }

  function shiftWindow(){
    var endDate=new Date();
    endDate.setSeconds(0,0);
    endDate.setMinutes(Math.floor(endDate.getMinutes()/10)*10+10);
    var startDate=new Date(endDate.getTime()-8*60*60000);
    return {name:"ROLLING",start:startDate,end:endDate,index:47,key:String(endDate.getTime())};
  }

  function slotTime(startDate,index){
    var time=new Date(startDate.getTime()+index*10*60000);
    return String(time.getHours()).padStart(2,"0")+":"+String(time.getMinutes()).padStart(2,"0");
  }

  function timelineStateFor(machine){
    var fault=currentFaultFor(machine.key),machineState=stateFor(machine.key);
    if(state.plant&&state.plant.status==="offline") return "no-data";
    if(fault) return fault.severity==="critical"||machineState==="aborted"||machineState==="stopped"?"major":"minor";
    if(state.mode==="changeover") return "changeover";
    if(state.mode==="cip") return "planned";
    if(machineState==="execute") return "running";
    if(machineState==="held") return "minor";
    if(machineState==="aborted") return "major";
    return "idle";
  }

  function seedTimeline(){
    if(!state.plant) return;
    var shift=shiftWindow(),seed=hashString(state.plant.key+shift.key+"line-timeline"),rand=makeRandom(seed);
    state.timeline={};state.timelineShiftKey=shift.key;
    machines.forEach(function(machine,machineIndex){
      var segments=[],previous=machine.key==="cip"?"idle":"running";
      for(var i=0;i<48;i++){
        if(i===shift.index){segments.push("future");continue;}
        var next="running",roll=rand();
        if(machine.key==="cip") next=roll<.91?"idle":roll<.97?"planned":"minor";
        else if(previous!=="running"&&rand()<.48) next=previous;
        else if(roll<.915) next="running";
        else if(roll<.955) next="minor";
        else if(roll<.974) next="major";
        else if(roll<.988) next="planned";
        else next="idle";
        if(state.plant.status==="maintenance"&&machineIndex===7&&i>=Math.max(0,shift.index-5)&&i<shift.index-1) next="planned";
        segments.push(next);previous=next;
      }
      if(machine.key!=="cip"&&machineIndex%2===1&&segments.indexOf("major")<0){
        var faultStart=6+(machineIndex*7)%31;
        segments[faultStart]="major";
        segments[faultStart+1]="major";
      }
      state.timeline[machine.key]=segments;
    });
  }

  function stampTimeline(){
    if(!state.plant) return;
    var shift=shiftWindow();
    if(state.timelineShiftKey!==shift.key||!state.timeline.mix) seedTimeline();
    var priority={future:0,running:1,"no-data":2,idle:2,changeover:3,planned:4,minor:5,major:6};
    machines.forEach(function(machine){
      var segments=state.timeline[machine.key]||[],live=timelineStateFor(machine),existing=segments[shift.index]||"future";
      if((priority[live]||0)>=(priority[existing]||0)) segments[shift.index]=live;
      state.timeline[machine.key]=segments;
    });
  }

  function formatMinutes(minutes){
    return Math.floor(minutes/60)+"h "+String(minutes%60).padStart(2,"0")+"m";
  }

  function renderLiveTimeline(){
    stampTimeline();
    var shift=shiftWindow(),statusNames={running:"Running",minor:"Minor stop",major:"Major stop",planned:"Planned stop",idle:"Idle",changeover:"Changeover","no-data":"No data",future:"Future"};
    var hourLabels=[];
    for(var hourIndex=0;hourIndex<=8;hourIndex++) hourLabels.push('<span>'+slotTime(shift.start,hourIndex*6)+'</span>');
    var rows=machines.map(function(machine){
      var live=timelineStateFor(machine),fault=currentFaultFor(machine.key),source=state.timeline[machine.key]||[],segments=[],elapsed=[];
      for(var i=0;i<48;i++){
        var segment=source[i]||"no-data";
        elapsed.push(segment);
        var segmentAt=new Date(shift.start.getTime()+i*10*60000).toISOString();
        var title=slotTime(shift.start,i)+"–"+slotTime(shift.start,i+1)+" · "+statusNames[segment];
        if(segment==="major"||segment==="planned"||segment==="minor"){
          var diagnostic=timelineDiagnosticForMachine(machine.key,i,segmentAt,segment);
          segments.push('<button type="button" class="timeline-segment '+segment+(i===shift.index?' current':'')+'" data-timeline-alarm="'+machine.key+'" data-timeline-kind="'+segment+'" data-timeline-index="'+i+'" data-error-at="'+segmentAt+'" data-tooltip-code="'+diagnostic.code+'" data-tooltip-label="'+diagnostic.label+'" data-tooltip-meaning="'+diagnostic.message+'" title="'+title+' · '+diagnostic.code+' · '+diagnostic.message+'" aria-label="'+machine.tag+' '+title+' '+diagnostic.code+' '+diagnostic.message+'"></button>');
        }else{
          segments.push('<span class="timeline-segment '+segment+(i===shift.index?' current':'')+'" title="'+title+'"></span>');
        }
      }
      var running=elapsed.filter(function(item){return item==="running";}).length;
      var available=machine.key==="cip"?"STANDBY":Math.round(running/Math.max(1,elapsed.length)*100)+"% AVAIL";
      var runtime=machine.key==="cip"?"Ready state":formatMinutes(running*10)+" run";
      var downtime=machine.key==="cip"?"On demand":formatMinutes((elapsed.length-running)*10)+" stopped";
      var liveLabel=fault?fault.code:(state.mode==="cip"?"CIP ACTIVE":packml[stateFor(machine.key)].label);
      return '<div class="timeline-row"><div class="timeline-machine-meta"><div class="timeline-machine-title"><i class="timeline-dot '+live+'"></i><div><strong>'+machine.tag+' · '+machine.name+'</strong><small>'+available+' · '+liveLabel+'</small></div><span class="timeline-live-state '+live+'">'+statusNames[live]+'</span></div><div class="timeline-machine-stats"><span>'+runtime+'</span><span>'+downtime+'</span></div></div><div class="timeline-track">'+segments.join("")+'</div></div>';
    }).join("");
    var lineState=state.faults.length?"CONSTRAINED":state.mode==="cip"?"SANITATION":state.plant.status==="offline"?"NO DATA":"RUNNING";
    var lineClass=state.faults.some(function(fault){return fault.severity==="critical";})?"major":state.faults.length?"minor":state.plant.status==="offline"?"no-data":state.mode==="cip"?"planned":"running";
    return '<article class="panel live-timeline-panel"><div class="panel-head"><div><h3>Live line timeline</h3><p>Rolling last-eight-hour machine-state history in ten-minute blocks. Alarm and PackML changes update the latest block immediately.</p></div><div class="timeline-head-status"><span class="timeline-live-state '+lineClass+'">LINE '+lineState+'</span><span class="packml-code">LAST 8 HOURS · '+slotTime(shift.start,0)+'–'+slotTime(shift.end,0)+'</span></div></div><div class="timeline-scroll"><div class="timeline-board"><div class="timeline-scale"><span>Machine / live state</span><div class="timeline-hours">'+hourLabels.join("")+'</div></div>'+rows+'</div></div><div class="timeline-legend"><span><i class="running"></i>Running</span><span><i class="minor"></i>Minor stop / held</span><span><i class="major"></i>Major stop / fault</span><span><i class="planned"></i>Planned stop / CIP</span><span><i class="idle"></i>Idle</span><span><i class="changeover"></i>Changeover</span><span><i class="no-data"></i>No data</span></div></article>';
  }

  function renderNetwork(){
    var markerHtml = Object.keys(plants).map(function(key){
      var p = plants[key];
      var labelLeft = key === "bengaluru" || key === "mumbai";
      var labelX = labelLeft ? p.x-14 : p.x+14;
      var anchor = labelLeft ? ' text-anchor="end"' : "";
      return '<g class="city-marker ' + p.status + '" data-plant="' + key + '" tabindex="0" role="button" aria-label="Select ' + p.city + ', ' + statusLabel(p.status) + '"><circle cx="' + p.x + '" cy="' + p.y + '" r="9"/><text x="' + labelX + '" y="' + (p.y-2) + '"' + anchor + '>' + p.city + '</text><text class="map-sub" x="' + labelX + '" y="' + (p.y+10) + '"' + anchor + '>' + p.capacity.toLocaleString() + ' BPH</text></g>';
    }).join("");
    var cards = Object.keys(plants).map(function(key){
      var p = plants[key];
      return '<button class="plant-card" type="button" data-plant="' + key + '"><span class="plant-rank">0' + p.rank + '</span><span><strong>' + p.city + ' · ' + p.site + '</strong><small>' + p.capacity.toLocaleString() + ' bottles/hour · ' + p.lines + ' PET lines<br>' + p.note + '</small></span><span class="status-chip ' + p.status + '">' + statusLabel(p.status) + '</span></button>';
    }).join("");
    $("networkHost").innerHTML = '<div class="network-grid"><article class="panel map-panel"><div class="panel-head"><div><h3>India beverage plant network</h3><p>Select a representative city hub to open its production, PackML, quality, maintenance and financial simulation.</p></div><span class="packml-code">MULTI-SITE</span></div><svg class="india-map" viewBox="0 0 520 520" role="img" aria-label="Detailed India outline map with five selectable beverage plants"><defs><pattern id="mapGrid" width="26" height="26" patternUnits="userSpaceOnUse"><path d="M26 0H0V26" class="map-grid-line"/></pattern></defs><rect class="map-ocean" x="0" y="0" width="520" height="520" rx="16"/><rect x="0" y="0" width="520" height="520" rx="16" fill="url(#mapGrid)"/><image class="india-shape" href="assets/india-outline.svg" x="54" y="12" width="412" height="480" preserveAspectRatio="xMidYMid meet"/><path class="map-route" d="M184 135L123 289L190 386L228 386M184 135L343 233L228 386"/>' + markerHtml + '<text class="map-country-label" x="245" y="260">INDIA</text><text class="map-ocean-label" x="286" y="488">INDIAN OCEAN</text></svg><div class="map-legend"><span><i style="background:#159879"></i>Online</span><span><i style="background:#d48b17"></i>Maintenance</span><span><i style="background:#c8404d"></i>Offline</span><span><i class="route-key"></i>Network link</span></div><div class="disclaimer">Representative demo locations across five major Indian cities; they are not asserted to be Varun Beverages facilities. Map geometry adapted by colour from <a href="https://commons.wikimedia.org/wiki/File:India_outline.svg" target="_blank" rel="noopener">India outline.svg</a>, CC BY-SA 3.0 via Wikimedia Commons.</div></article><aside class="panel plant-directory"><div class="panel-head"><div><h3>Production hubs</h3><p>Portfolio view · choose any location</p></div></div><div class="plant-list">' + cards + '</div><div class="source-note"><strong>Reference model:</strong> Product families follow Varun Beverages’ public PepsiCo-licensed portfolio. Equipment naming follows one real OEM, Krones. This independent demonstration is not affiliated with or endorsed by Varun Beverages, PepsiCo or Krones.</div></aside></div>';
  }

  var machineAnimationAssets = {
    mixer:"assets/machines/mx-101.svg",
    blower:"assets/machines/bm-201.svg",
    filler:"assets/machines/fl-301.svg",
    inspector:"assets/machines/in-401.svg",
    labeller:"assets/machines/lb-501.svg",
    conveyor:"assets/machines/cv-601.svg",
    packer:"assets/machines/pk-701.svg",
    palletizer:"assets/machines/pl-801.svg",
    cip:"assets/machines/cip-901.svg"
  };

  function suppliedMachineAnimation(type,stateName){
    var asset = machineAnimationAssets[type];
    if(!asset) return "";
    var cls = stateName === "execute" ? "running" : stateName;
    var label = type.replace(/(^|[-_])\w/g,function(letter){ return letter.replace(/[-_]/,"").toUpperCase(); });
    return '<div class="machine-svg machine-asset ' + cls + '" data-machine-animation-state="' + stateName + '"><img class="machine-animation-object" src="' + asset + '" data-machine-animation data-state="' + stateName + '" alt="' + label + ' machine animation" decoding="async"><span class="machine-animation-beacon" aria-hidden="true"></span></div>';
  }

  function blowerAnimation(stateName){
    var cls=stateName === "execute" ? "running" : stateName;
    return '<div class="machine-svg machine-asset '+cls+'"><svg class="machine-animation-object" viewBox="0 0 340 170" role="img" aria-label="BM-201 stretch blow moulder"><rect x="28" y="25" width="284" height="112" rx="12" fill="#f8fcfd" stroke="#397c96" stroke-width="5"/><rect x="48" y="43" width="145" height="76" rx="5" fill="#dcecf1" stroke="#397c96" stroke-width="4"/><g class="bm-wheel"><circle cx="120" cy="81" r="30" fill="#1598b8"/><path d="M120 54l9 20 22 7-22 7-9 20-8-20-22-7 22-7z" fill="#e6f5f8"/></g><path d="M222 47h56M222 81h56M222 115h56" stroke="#1598b8" stroke-width="7" stroke-linecap="round"/><rect x="267" y="39" width="10" height="84" fill="#28abc2"/></svg><span class="machine-animation-beacon" aria-hidden="true"></span></div>';
  }

  function machineSvg(type,stateName){
    if(type === "blower") return suppliedMachineAnimation(type,stateName) || blowerAnimation(stateName);
    var supplied = suppliedMachineAnimation(type,stateName);
    if(supplied) return supplied;
    var cls = "machine-svg " + (stateName === "execute" ? "running" : stateName);
    var commonStart = '<svg class="' + cls + '" viewBox="0 0 150 82" aria-hidden="true">';
    var end = '</svg>';
    if(type === "mixer") return commonStart + '<path class="frame" d="M35 15h80l-5 50H40z"/><path class="product" opacity=".28" d="M42 36h66l-3 25H45z"/><ellipse class="steel" cx="75" cy="16" rx="40" ry="7"/><rect class="accent" x="67" y="5" width="16" height="12" rx="3"/><path class="line" d="M75 16v38"/><g class="agitator"><ellipse class="steel" cx="75" cy="50" rx="25" ry="7"/><path class="accent" d="M48 47h24l3 3-3 3H48zM102 47H78l-3 3 3 3h24z"/></g><path class="mix-flow" d="M48 41c8-8 17-8 25 0s17 8 28 0M48 56c8-7 17-7 25 0s17 7 28 0"/><path class="line" d="M13 30h22M110 51h27"/><circle class="product" cx="17" cy="30" r="4"/></svg>';
    if(type === "blower") return commonStart + '<rect class="frame" x="20" y="13" width="110" height="56" rx="7"/><path class="steel" d="M29 22h55v38H29z"/><g class="rotor"><circle class="accent" cx="57" cy="41" r="15"/><path fill="#fff" d="M57 27l5 11 10 3-10 4-5 10-4-10-10-4 10-3z"/></g><path class="line" d="M88 27h33M88 41h33M88 55h33"/><path class="product" d="M109 18h8v46h-8z"/></svg>';
    if(type === "filler") return commonStart + '<rect class="frame" x="18" y="12" width="114" height="58" rx="8"/><g class="slow-rotor"><circle class="steel" cx="70" cy="41" r="24"/><circle class="accent" cx="70" cy="41" r="8"/><circle class="product" cx="70" cy="20" r="3"/><circle class="product" cx="91" cy="41" r="3"/><circle class="product" cx="70" cy="62" r="3"/><circle class="product" cx="49" cy="41" r="3"/></g><path class="line" d="M103 22v38M112 22v38M121 22v38"/></svg>';
    if(type === "inspector") return commonStart + '<path class="line" d="M12 60h126"/><rect class="frame" x="45" y="12" width="60" height="49" rx="5"/><path class="accent" d="M58 20h34v15H58z"/><circle fill="#fff" cx="75" cy="27" r="5"/><path class="product" d="M70 42h10v18H70z"/><path class="line" d="M22 49h22M106 49h22"/></svg>';
    if(type === "labeller") return commonStart + '<rect class="frame" x="18" y="12" width="114" height="58" rx="7"/><g class="rotor"><circle class="steel" cx="54" cy="40" r="21"/><circle class="accent" cx="54" cy="40" r="6"/></g><g class="slow-rotor"><circle class="steel" cx="101" cy="29" r="11"/><circle class="accent" cx="101" cy="29" r="4"/></g><path class="product" d="M91 46h15v17H91z"/><path class="line" d="M75 26q13-11 19-5"/></svg>';
    if(type === "conveyor") return commonStart + '<path class="line" d="M12 57h126"/><path class="line" d="M12 66h126"/><circle class="steel" cx="25" cy="62" r="5"/><circle class="steel" cx="55" cy="62" r="5"/><circle class="steel" cx="85" cy="62" r="5"/><circle class="steel" cx="115" cy="62" r="5"/><g class="belt-item"><path class="product" d="M18 35h11v21H18z"/><path class="product" d="M42 35h11v21H42z"/><path class="product" d="M66 35h11v21H66z"/></g></svg>';
    if(type === "packer") return commonStart + '<rect class="frame" x="20" y="15" width="110" height="54" rx="6"/><path class="steel" d="M29 25h58v34H29z"/><g class="rotor"><circle class="accent" cx="107" cy="31" r="10"/><circle fill="#fff" cx="107" cy="31" r="3"/></g><path class="line" d="M94 39q13 5 20 21"/><g class="belt-item"><rect class="product" x="35" y="42" width="20" height="14" rx="2"/><rect class="product" x="60" y="42" width="20" height="14" rx="2"/></g></svg>';
    if(type === "palletizer") return commonStart + '<path class="line" d="M8 69h134"/><path class="steel" d="M13 63h42v6H13z"/><rect class="product" x="17" y="52" width="16" height="10" rx="1"/><rect class="product" x="35" y="52" width="16" height="10" rx="1"/><rect class="product" x="26" y="41" width="16" height="10" rx="1"/><path class="frame" d="M62 12h75v55H62z" fill="none" stroke-dasharray="4 3"/><rect class="steel" x="74" y="57" width="22" height="11" rx="2"/><rect class="accent" x="79" y="43" width="12" height="16" rx="3"/><circle class="steel" cx="85" cy="43" r="6"/><g class="pallet-arm"><path class="line robot-link" d="M85 43L101 24L121 31"/><circle class="accent" cx="101" cy="24" r="5"/><circle class="steel" cx="121" cy="31" r="4"/><path class="line" d="M121 31v8"/><path class="accent" d="M109 39h24v5h-24z"/><rect class="product" x="111" y="45" width="20" height="11" rx="2"/></g><path class="line" d="M59 60h13M98 60h39"/></svg>';
    return commonStart + '<rect class="frame" x="18" y="12" width="114" height="58" rx="7"/><path class="steel" d="M28 20h34v42H28zM87 20h34v42H87z"/><path class="line" d="M45 20v42M104 20v42M62 30h25M62 52h25"/><g class="rotor"><circle class="accent" cx="75" cy="41" r="9"/><path fill="#fff" d="M75 34v14M68 41h14"/></g></svg>';
  }

  function renderOverview(){
    var t = state.telemetry, p = state.product, plant = state.plant;
    var kpis = [
      ["Line speed",Math.round(t.speed).toLocaleString() + " bph",Math.round(t.target).toLocaleString() + " target"],
      ["Good production",Math.round(state.orderGood).toLocaleString(),Math.round(state.orderTarget).toLocaleString() + " order"],
      ["OEE",fmt(t.oee,1) + "%","A × P × Q"],
      ["Reject rate",fmt(t.reject,2) + "%","Checkmat verified"],
      ["Electrical load",Math.round(t.power) + " kW","Line 01 demand"],
      ["PackML status",state.faults.length ? "CONSTRAINED" : state.mode === "cip" ? "CIP" : "EXECUTE",state.faults.length + " active condition(s)"]
    ].map(function(item,index){ return '<article class="kpi"><span>' + item[0] + '</span><strong class="' + (index===2&&t.oee>82?"good":index===3&&t.reject>1.2?"bad":"") + '">' + item[1] + '</strong><small>' + item[2] + '</small></article>'; }).join("");
    var nodes = machines.map(function(m){
      var sm=stateFor(m.key),isRed=sm === "aborted" || sm === "stopped",diagnostic=isRed?diagnosticForMachine(m.key):null;
      return '<article class="line-node" data-machine-key="' + m.key + '" data-machine-tag="' + m.tag + '">' + machineSvg(m.type,sm) + '<strong>' + m.name + '</strong><small>' + m.model + '</small>' + stateMarkup(m.key) + (diagnostic?'<button class="line-error-link" type="button" data-line-alarm="' + m.key + '" title="Open ' + diagnostic.code + ' alarm detail"><span>FAULT CODE</span><b>' + diagnostic.code + '</b></button>':'') + '</article>';
    }).join("");
    var progress = clamp(state.orderGood/state.orderTarget*100,0,100);
    $("overviewHost").innerHTML = pageHeading("BEVERAGE PRODUCTION / LINE 01","Production overview","Live simulated production, product-quality and PackML state coordination across a single-manufacturer PET line.","SIMULATED LIVE") + '<div class="kpi-grid">' + kpis + '</div><div class="overview-layout"><article class="panel line-panel"><div class="panel-head"><div><h3>Krones integrated PET production line</h3><p>Contiflow → Contiform → Modulfill → Checkmat → Ergomodul → SynCo → Variopac → Modulpal, with VarioClean CIP.</p></div><span class="packml-code">LINE 01 · ' + Math.round(t.speed).toLocaleString() + ' BPH</span></div><div class="line-product-preview" style="--product-color:' + p.color + '"><div class="line-bottle-stage">' + productBottle(p,"line-bottle-image") + '</div><div class="line-product-copy"><span>ACTIVE PACKAGE ON LINE</span><strong>' + p.name + ' · ' + p.size + '</strong><small>' + p.family + ' · ' + p.preform + ' g preform · ' + p.casePack + ' bottles/case</small></div><div class="line-product-spec"><span>Recipe</span><strong>' + fmt(p.brix,1) + ' °Bx</strong><small>' + (p.co2>0?fmt(p.co2,2)+' vol CO₂':'Still beverage') + '</small></div></div><div class="line-scroll"><div class="line-flow">' + nodes + '</div></div></article><aside class="panel order-card"><div class="panel-head"><div><h3>Current production order</h3><p>Recipe and order execution</p></div><span class="product-chip" style="background:' + p.color + '18;color:' + p.color + '">' + p.family + '</span></div><div class="order-product" style="--product-color:' + p.color + '"><div class="order-bottle-stage">' + productBottle(p,"order-bottle-image") + '</div><div class="order-product-copy"><span>ACTIVE SKU</span><h3>' + p.name + '</h3><p>' + p.size + ' · PET · Batch ' + batchCode() + '</p></div></div><div class="order-meta"><div><span>Order target</span><strong>' + state.orderTarget.toLocaleString() + '</strong></div><div><span>Good bottles</span><strong>' + Math.round(state.orderGood).toLocaleString() + '</strong></div><div><span>Remaining</span><strong>' + Math.max(0,Math.round(state.orderTarget-state.orderGood)).toLocaleString() + '</strong></div><div><span>Estimated finish</span><strong>' + estimatedFinish() + '</strong></div></div><div class="progress"><i style="width:' + progress + '%"></i></div><div class="source-note"><strong>Operational reference:</strong> All equipment cards use Krones product-family names. Production values and the plant network are a GlobalXperts simulation.</div></aside></div>';
    var overviewLayout=$("overviewHost").querySelector(".overview-layout");
    if(overviewLayout) overviewLayout.insertAdjacentHTML("beforebegin",renderLiveTimeline());
  }

  function batchCode(){
    var d = new Date(state.batchStart);
    return "IN-" + String(d.getMonth()+1).padStart(2,"0") + String(d.getDate()).padStart(2,"0") + "-" + state.product.id.slice(0,3).toUpperCase();
  }
  function estimatedFinish(){
    var remaining = Math.max(0,state.orderTarget-state.orderGood);
    if(state.telemetry.speed < 50) return "ON HOLD";
    var hours = remaining/Math.max(1,state.telemetry.speed*(1-state.telemetry.reject/100));
    var finish = new Date(Date.now()+hours*3600000);
    return finish.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
  }

  function machineMetrics(machine,index){
    var t = state.telemetry, fault = currentFaultFor(machine.key);
    var statePenalty = stateFor(machine.key) === "aborted" ? 1.7 : stateFor(machine.key) === "held" ? .9 : 0;
    var vibration = 1.4 + index*.14 + statePenalty + Math.sin((state.tick+index*9)/18)*.18;
    var temp = 42 + index*1.7 + statePenalty*7 + Math.sin((state.tick+index*7)/24)*1.2;
    var load = machinePowerKw(machine) * (1+statePenalty*.04);
    var palletLayers = clamp(Math.round(t.speed/Math.max(1,state.product.casePack*12)),0,340);
    var primary = machine.key === "blow" ? fmt(t.blowPressure,1)+" bar" : machine.key === "fill" ? fmt(t.bowl,2)+" bar" : machine.key === "label" ? fmt(t.label,2)+" mm" : machine.key === "convey" ? fmt(t.accumulation,0)+"%" : machine.key === "pack" ? fmt(t.filmTemp,0)+" °C" : machine.key === "mix" ? fmt(t.brix,2)+" °Bx" : machine.key === "inspect" ? fmt(t.reject,2)+"%" : machine.key === "pallet" ? palletLayers+" layers/h" : state.mode === "cip" ? "CYCLE ACTIVE" : "READY";
    return {primary:primary,vibration:fmt(vibration,1)+" mm/s",load:Math.round(load)+" kW",temp:fmt(temp,0)+" °C",fault:fault};
  }

  function renderEquipment(){
    var cards = machines.map(function(m,index){
      var sm = stateFor(m.key), meta = packml[sm], metric = machineMetrics(m,index), fault = metric.fault;
      return '<article class="machine-card ' + (sm==="aborted"?"error":sm==="held"?"warning":"") + '"><header class="machine-head"><div><span>' + m.tag + ' · KRONES</span><h3>' + m.name + '</h3></div>' + stateMarkup(m.key) + '</header><div class="machine-body"><div class="machine-visual">' + machineSvg(m.type,sm) + '</div><div class="machine-data"><div><span>' + m.signal + '</span><strong>' + metric.primary + '</strong></div><div><span>Vibration</span><strong>' + metric.vibration + '</strong></div><div><span>Power</span><strong>' + metric.load + '</strong></div></div><div class="code-row"><span class="packml-code">StateCurrent ' + meta.value + '</span><span class="severity ' + (fault?fault.severity:"info") + '">' + (fault?fault.code:"GOOD") + '</span></div>' + (fault?'<div class="disclaimer"><strong>' + fault.message + '</strong><br>' + fault.effect + '</div>':'') + '<div class="machine-actions"><button class="state-btn run" data-machine="' + m.key + '" data-machine-state="execute">Execute 6</button><button class="state-btn" data-machine="' + m.key + '" data-machine-state="held">Held 11</button><button class="state-btn" data-machine="' + m.key + '" data-machine-state="stopped">Stop 2</button><button class="state-btn abort" data-machine="' + m.key + '" data-machine-state="aborted">Abort 9</button></div></div></article>';
    }).join("");
    $("equipmentHost").innerHTML = pageHeading("PACKAGING AUTOMATION / ASSET STATES","Equipment status","One Krones equipment family across process, blow-mould, fill, inspection, labelling, conveying, packing, palletising and CIP.","PACKML / ISA-TR88") + '<div class="machine-grid">' + cards + '</div><div class="source-note"><strong>Code integrity:</strong> PackML StateCurrent values are standards-based. Individual diagnostic IDs ending in “-D” are intentionally labeled demo codes because exact Krones PLC message numbers depend on machine generation, options and commissioned project software.</div>';
  }

  function specCard(label,value,target,deviation,unit){
    var abs = Math.abs(deviation), cls = abs > 1 ? "bad" : abs > .65 ? "warn" : "";
    var width = clamp(72 + deviation*18,8,100);
    return '<article class="spec-card ' + cls + '"><span>' + label + '</span><strong>' + value + ' ' + unit + '</strong><small>Recipe target ' + target + ' ' + unit + '</small><div class="spec-bar"><i style="width:' + width + '%"></i></div></article>';
  }

  function renderQuality(){
    var t = state.telemetry,p = state.product;
    var specs = [
      specCard("Brix",fmt(t.brix,2),fmt(p.brix,2),(t.brix-p.brix)/Math.max(.1,p.brix*.02),"°Bx"),
      specCard("Carbonation",fmt(t.co2,2),fmt(p.co2,2),(t.co2-p.co2)/Math.max(.05,p.co2*.025),"vol"),
      specCard("Fill temperature",fmt(t.temp,1),fmt(p.temp,1),(t.temp-p.temp)/1.2,"°C"),
      specCard("Closure torque",fmt(t.torque,2),fmt(p.torque,2),(t.torque-p.torque)/.12,"N·m"),
      specCard("Label offset",fmt(t.label,2),fmt(p.label,2),(t.label-p.label)/.35,"mm"),
      specCard("Blow pressure",fmt(t.blowPressure,1),"35.0",(t.blowPressure-35)/1.7,"bar"),
      specCard("Filler bowl",fmt(t.bowl,2),p.co2>0?"3.25":"1.70",(t.bowl-(p.co2>0?3.25:1.7))/.18,"bar"),
      specCard("Reject rate",fmt(t.reject,2),"< 1.00",(t.reject-.65)/.8,"%")
    ].join("");
    var rejects = [["Blow moulding — wall / base geometry",.22,"BM-201"],["Filling — under / overfill",.29,"FL-301"],["Closure — cap / torque",.17,"FL-301"],["Inspection — fill / closure check",.17,"IN-401"],["Labelling — skew / position",.09,"LB-501"],["Coding — unreadable / missing code",.06,"IN-401"]];
    var rejectTotal=Math.round(state.telemetry.output*t.reject/100);
    var rejectHtml = rejects.map(function(r){ var count=Math.round(rejectTotal*r[1]); return '<div class="reject-row"><span>' + r[0] + '<small>'+r[2]+'</small></span><div class="mini-bar"><i style="width:' + clamp(r[1]*100,3,100) + '%"></i></div><strong>' + count.toLocaleString() + '</strong></div>'; }).join("");
    var rejectionSummary='<div class="reject-summary"><div><span>Rejected bottles</span><strong>'+rejectTotal.toLocaleString()+'</strong></div><div><span>Rejection rate</span><strong>'+fmt(t.reject,2)+'%</strong></div><div><span>Inspected output</span><strong>'+Math.round(t.output).toLocaleString()+'</strong></div><div><span>Disposition</span><strong>Quarantine / review</strong></div></div>';
    $("qualityHost").innerHTML = pageHeading("QUALITY ASSURANCE / PRODUCT RELEASE","Quality & traceability","Recipe-sensitive product, package and inspection data with batch genealogy and simulated release controls.","CHECKMAT / LAB") + '<div class="quality-layout"><article class="panel quality-specs"><div class="panel-head"><div><h3>' + p.name + ' · ' + p.size + ' quality window</h3><p>Live simulated laboratory and in-line measurements</p></div><span class="product-chip" style="background:' + p.color + '18;color:' + p.color + '">' + p.family + '</span></div><div class="spec-grid">' + specs + '</div></article><div class="quality-side"><article class="panel batch-card"><div class="panel-head"><div><h3>Batch genealogy</h3><p>Representative material trace</p></div><span class="packml-code">' + batchCode() + '</span></div><div class="trace-list"><div class="trace-row"><span>Concentrate lot</span><strong>CON-' + state.product.id.slice(0,4).toUpperCase() + '-2418</strong></div><div class="trace-row"><span>Preform lot</span><strong>PET-' + p.preform + 'G-11B</strong></div><div class="trace-row"><span>Closure lot</span><strong>CAP-28MM-7C</strong></div><div class="trace-row"><span>Label roll</span><strong>LBL-' + state.product.id.slice(0,3).toUpperCase() + '-084</strong></div><div class="trace-row"><span>Production status</span><strong>' + (state.faults.length?"HOLD / REVIEW":"RELEASE ELIGIBLE") + '</strong></div></div></article></div><article class="panel trace-card reject-full"><div class="panel-head"><div><h3>Rejected bottle analysis</h3><p>Counts by reject stage and detected reason for batch '+batchCode()+'</p></div></div>'+rejectionSummary+'<div class="reject-list">' + rejectHtml + '</div><p class="source-note">Bottle counts are simulated estimates derived from output and reject-rate telemetry.</p></article></div>';
  }

  function points(values,width,height,min,max){
    if(!values.length) return "";
    var lo = min == null ? Math.min.apply(null,values) : min;
    var hi = max == null ? Math.max.apply(null,values) : max;
    var span = Math.max(.001,hi-lo);
    return values.map(function(v,i){ return (i/(Math.max(1,values.length-1))*width).toFixed(1)+","+(height-(v-lo)/span*height).toFixed(1); }).join(" ");
  }

  function renderTrends(){
    var h = state.history, t = state.telemetry;
    var speed = h.speed.length?h.speed:[0,t.speed], power=h.power.length?h.power:[0,t.power], reject=h.reject.length?h.reject:[0,t.reject];
    var speedPts = points(speed,760,230,0,state.plant.capacity*1.1);
    var powerScale = Math.max(950,Math.max.apply(null,power.concat([t.power]))*1.15);
    var powerPts = points(power,760,230,0,powerScale);
    var rejectPts = points(reject,760,230,0,5);
    var rows = [["Availability",t.availability*100],["Performance",t.performance*100],["Quality",t.quality*100]];
    var oeeRows = rows.map(function(r){ return '<div class="oee-row"><div><span>' + r[0] + '</span><strong>' + fmt(r[1],1) + '%</strong></div><div class="progress"><i style="width:' + clamp(r[1],0,100) + '%"></i></div></div>'; }).join("");
    var rawMachinePowers=currentMachinePowers(),rawMachineTotal=rawMachinePowers.reduce(function(sum,item){return sum+item.kw;},0);
    var sharedUtilityBudget=Math.max(25,t.power*.06),machineBudget=Math.max(0,t.power-sharedUtilityBudget);
    var allocationScale=Math.min(1,machineBudget/Math.max(1,rawMachineTotal));
    var machinePowers=rawMachinePowers.map(function(item){return {machine:item.machine,kw:item.kw*allocationScale};});
    var machineTotal=machinePowers.reduce(function(sum,item){return sum+item.kw;},0);
    var energyIntensity=t.speed>100?t.power/(t.speed/1000):0;
    var linePowers=[];
    for(var i=0;i<state.plant.lines;i++){
      var relative=i===0?1:.82+((i*13+state.plant.rank*5)%17)/100;
      var lineKw=i===0?t.power:t.power*relative;
      var lineState=i===0?(state.faults.length?"CONSTRAINED":state.mode==="cip"?"CIP":"RUNNING"):(state.plant.status==="maintenance"&&i===state.plant.lines-1?"MAINTENANCE":"RUNNING");
      linePowers.push({name:"Line "+String(i+1).padStart(2,"0"),kw:lineKw,state:lineState});
    }
    var plantPower=linePowers.reduce(function(sum,line){return sum+line.kw;},0);
    var linePowerCards=linePowers.map(function(line){return '<article class="line-power-card"><div><span>'+line.name+'</span><em class="'+(line.state==="RUNNING"?"good":"warn")+'">'+line.state+'</em></div><strong>'+Math.round(line.kw)+' kW</strong><small>'+fmt(line.kw*20/1000,1)+' MWh / 20 h production day</small><div class="power-bar"><i style="width:'+clamp(line.kw/powerScale*100,4,100)+'%"></i></div></article>';}).join("");
    var machinePowerRows=machinePowers.map(function(item){var share=item.kw/Math.max(1,t.power)*100;var perK=item.kw/Math.max(.1,t.speed/1000);return '<div class="machine-power-row"><div><strong>'+item.machine.tag+' · '+item.machine.name+'</strong><small>'+Math.round(item.kw)+' kW · '+fmt(perK,1)+' kWh/1,000 bottles</small></div><span>'+fmt(share,1)+'%</span><div class="power-bar"><i style="width:'+clamp(share*2.2,2,100)+'%"></i></div></div>';}).join("");
    $("trendsHost").innerHTML = pageHeading("HISTORIAN / PERFORMANCE","Trends & OEE","A six-minute historian plus reconciled machine and multi-line power allocation, rejects and standard OEE components.","360 LIVE SAMPLES") + '<div class="trend-layout"><article class="panel chart-card"><div class="chart-toolbar"><div><h3>Line performance trend</h3><p>Rolling live history · independent scales for demonstration</p></div><div class="legend"><span><i style="background:#147db4"></i>Speed</span><span><i style="background:#d28a18"></i>Power</span><span><i style="background:#c54250"></i>Reject</span></div></div><svg class="trend-chart" viewBox="0 0 800 270" role="img" aria-label="Line speed, power and reject trend"><line class="gridline" x1="20" y1="20" x2="780" y2="20"/><line class="gridline" x1="20" y1="77" x2="780" y2="77"/><line class="gridline" x1="20" y1="135" x2="780" y2="135"/><line class="gridline" x1="20" y1="192" x2="780" y2="192"/><line class="gridline" x1="20" y1="250" x2="780" y2="250"/><g transform="translate(20 20)"><polyline class="line-speed" points="' + speedPts + '"/><polyline class="line-power" points="' + powerPts + '"/><polyline class="line-reject" points="' + rejectPts + '"/></g><text class="chart-label" x="20" y="265">−6 min</text><text class="chart-label" x="742" y="265">now</text></svg></article><aside class="panel oee-card"><div class="panel-head"><div><h3>Overall equipment effectiveness</h3><p>Availability × Performance × Quality</p></div></div><div class="oee-score" style="--oee:' + clamp(t.oee,0,100) + '%"><div><strong>' + fmt(t.oee,1) + '%</strong><span>Line OEE</span></div></div><div class="oee-stack">' + oeeRows + '</div><div class="source-note">OEE is calculated from the simulated PackML state, actual-to-ideal rate and good output. It is not a VBL or Krones benchmark.</div></aside></div><div class="power-layout"><article class="panel power-panel"><div class="panel-head"><div><h3>Plant line power</h3><p>Modeled present demand across '+state.plant.lines+' PET lines</p></div><span class="packml-code">'+Math.round(plantPower).toLocaleString()+' kW PLANT</span></div><div class="line-power-grid">'+linePowerCards+'</div></article><article class="panel machine-power-panel"><div class="panel-head"><div><h3>Line 01 machine allocation</h3><p>Connected load × PackML state × throughput</p></div><span class="packml-code">'+fmt(energyIntensity,1)+' kWh/1k</span></div><div class="machine-power-list">'+machinePowerRows+'</div><div class="source-note">Machine allocation totals '+Math.round(machineTotal)+' kW; the remaining '+Math.max(0,Math.round(t.power-machineTotal))+' kW represents compressed air, cooling, pumps and shared line utilities. Values are engineering simulation estimates, not OEM guarantees.</div></article></div>';
  }

  function eventMessageHtml(message){
    return message.replace(/^([A-Z]{2}-D\d{3}|LN-D\d{3})/, '<span class="fault-code">$1</span>');
  }

  function selectedAlarmDetailMarkup(){
    if(!state.selectedAlarmMachine) return "";
    var key=state.selectedAlarmMachine,machine=currentMachine(key),diagnostic=state.selectedAlarmOverride || diagnosticForMachine(key),sm=stateFor(key),meta=packml[sm];
    if(!machine) return "";
    if(!currentFaultFor(key) && state.selectedAlarmAt) diagnostic.activatedAt=state.selectedAlarmAt;
    var activated=new Date(diagnostic.activatedAt),activatedText=activated.toLocaleString([],{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit",second:"2-digit"});
    var planned=diagnostic.kind==="planned",minor=diagnostic.kind==="minor";
    var kicker=planned?"SELECTED MACHINE / PLANNED-STOP RECORD":minor?"SELECTED MACHINE / MINOR-STOP RECORD":"SELECTED MACHINE / FAULT CORRELATION";
    var copy=planned?"Scheduled reason, operational purpose, assigned operator and connected planned-stop report.":minor?"Controlled-pause reason, line response, assigned operator and connected minor-stop report.":"Machine diagnostic, meaning, affected operator and connected line-down report.";
    var codeLabel=planned?"WORK CODE":minor?"STOP CODE":"ERROR CODE",eventLabel=planned?"Why it was planned":minor?"Why it paused":"What happened",effectLabel=planned?"Planned-stop purpose":minor?"Line response":"Operational meaning",stateText=planned?"Scheduled stop · approved window":minor?"Minor stop · controlled hold":"PackML "+meta.value+" · "+meta.label;
    return '<article id="selectedAlarmDetail" class="panel alarm-detail-card'+(planned?' planned-detail':minor?' minor-detail':'')+'"><div class="alarm-detail-top"><div><span class="kicker">' + kicker + '</span><h3>' + machine.tag + ' · ' + machine.name + '</h3><p>' + copy + '</p></div><span class="severity ' + diagnostic.severity + '">' + (minor?'MINOR':diagnostic.severity.toUpperCase()) + '</span></div><div class="alarm-detail-code"><span>' + codeLabel + '</span><strong>' + diagnostic.code + '</strong><small>' + diagnostic.label + '</small></div><div class="alarm-detail-grid"><div><span>' + eventLabel + '</span><strong>' + diagnostic.message + '</strong></div><div><span>' + effectLabel + '</span><strong>' + diagnostic.effect + '</strong></div><div><span>Machine state</span><strong>' + stateText + '</strong></div><div><span>' + (planned?'Scheduled at':minor?'Recorded at':'First recorded') + '</span><strong>' + activatedText + '</strong></div></div><div id="operatorCorrelation" class="operator-correlation" data-machine-key="' + key + '" data-machine-tag="' + machine.tag + '" data-error-code="' + diagnostic.code + '" data-error-label="' + diagnostic.label + '" data-error-meaning="' + diagnostic.message + '" data-error-at="' + diagnostic.activatedAt + '" data-plant="' + (state.plant?state.plant.key:"") + '" data-historical="' + (diagnostic.historical?"true":"false") + '" data-planned="' + (planned?'true':'false') + '" data-record-kind="' + (diagnostic.kind||'fault') + '"></div><div class="alarm-detail-actions"><button class="secondary-btn" type="button" data-page="overview">Return to line overview</button><button class="mini-btn ai" type="button" data-ai="' + key + '">AI preventive measures</button></div></article>';
  }

  function renderAlarms(){
    var select = scenarios.map(function(s){ return '<option value="' + s.id + '">' + s.label + '</option>'; }).join("");
    var active = state.faults;
    var critical = active.filter(function(a){return a.severity==="critical";}).length;
    var unack = active.filter(function(a){return !state.acknowledged[a.code];}).length;
    var lineConstraint = machines.reduce(function(max,m){ return m.key === "cip" ? max : Math.max(max,1-packml[stateFor(m.key)].factor); },0);
    var rows = active.length ? active.map(function(a){
      var machine = currentMachine(a.machine), sm = stateFor(a.machine);
      return '<div class="alarm-row"><span class="severity ' + a.severity + '">' + a.severity.toUpperCase() + '</span><div class="alarm-copy"><strong><span class="fault-code">' + a.code + '</span> · ' + (machine?machine.tag:"LINE") + ' · ' + a.label + '</strong><small>' + a.message + ' · PackML ' + packml[sm].value + ' ' + packml[sm].label + '</small></div><div class="alarm-actions"><button class="mini-btn ai" data-ai="' + a.machine + '">AI PREVENTIVE MEASURES</button><button class="mini-btn" data-ack="' + a.code + '" ' + (state.acknowledged[a.code]?"disabled":"") + '>' + (state.acknowledged[a.code]?"ACKNOWLEDGED":"ACKNOWLEDGE") + '</button></div></div>';
    }).join("") : '<div class="empty-state"><strong>All monitored line assets are available.</strong>No active simulated alarms or manual PackML constraints.</div>';
    var events = state.events.length ? state.events.map(function(e,index){ return '<div class="event-row"><time>' + e.time.toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",second:"2-digit"}) + '</time><span class="severity ' + e.severity + '">' + e.severity.toUpperCase() + '</span><p>' + eventMessageHtml(e.message) + '</p></div>'; }).join("") : '<div class="empty-state">No events recorded.</div>';
    $("alarmsHost").innerHTML = pageHeading("LINE SUPERVISION / ANNUNCIATION","Alarms & events","Manual training scenarios coordinate equipment PackML states, line response, event history and AI-suggested preventive guidance.","OPERATOR TRAINING") + selectedAlarmDetailMarkup() + '<article class="panel alarm-console"><div class="panel-head"><div><h3>Scenario and diagnostic injection</h3><p>Demonstrate first-out faults, cascading holds, acknowledgements and recovery guidance.</p></div><span class="packml-code">DEMO CODES</span></div><div class="scenario-controls"><label>Simulated line condition<select id="scenarioSelect" class="scenario-select">' + select + '</select></label><button id="activateScenario" class="action-btn primary" type="button">Activate condition</button><button id="randomScenario" class="action-btn" type="button">Random condition</button><button id="clearFaults" class="action-btn danger" type="button">Clear injected</button></div></article><div class="alarm-summary"><article class="summary-card"><span>Critical conditions</span><strong>' + critical + '</strong></article><article class="summary-card"><span>Warnings / holds</span><strong>' + (active.length-critical) + '</strong></article><article class="summary-card"><span>Unacknowledged</span><strong>' + unack + '</strong></article><article class="summary-card"><span>Line constraint</span><strong>' + Math.round(lineConstraint*100) + '%</strong></article></div><div class="alarms-layout"><article class="panel alarm-list"><div class="panel-head"><div><h3>Active diagnostics</h3><p>First-out condition and operator action</p></div></div>' + rows + '<div class="source-note">PackML values are standards-based. “CF-D…”, “MF-D…” and similar IDs are GlobalXperts demonstration diagnostics, not claimed Krones service codes.</div></article><aside class="panel event-panel"><div class="panel-head"><div><h3>Event timeline</h3><p>Newest events first</p></div></div><div class="event-list">' + events + '</div></aside></div>';
  }

  function maintenanceRecord(machine,index){
    var sm = stateFor(machine.key), metric = machineMetrics(machine,index);
    var faultPenalty = sm === "aborted" ? 36 : sm === "held" ? 18 : sm === "stopped" ? 8 : 0;
    var stress = (parseFloat(metric.vibration)-2.2)*3 + Math.max(0,state.telemetry.reject-1)*3;
    var health = clamp(Math.round(97-machine.age/machine.life*15-faultPenalty-stress),25,98);
    var remaining = clamp(machine.life*Math.pow(health/100,1.45)-machine.age*.25,.2,machine.life);
    var risk = health<55?"bad":health<76?"warn":"";
    var action = sm==="aborted"?"Correct active fault before reset":health<70?"Plan condition-based inspection":"Routine OEM inspection";
    return {health:health,remaining:remaining,risk:risk,metric:metric,action:action};
  }

  function renderMaintenance(){
    var records = machines.map(maintenanceRecord);
    var healthy=records.filter(function(r){return r.health>=76;}).length;
    var attention=records.filter(function(r){return r.health<76&&r.health>=55;}).length;
    var critical=records.filter(function(r){return r.health<55;}).length;
    var capex=records.reduce(function(sum,r,i){return sum+(r.remaining<1.5?(machines[i].power*18000+1800000):0);},0);
    var summary = [["Healthy assets",healthy],["Attention required",attention],["Critical risk",critical],["12-month provision",money(capex)]].map(function(r){return '<article class="summary-card"><span>'+r[0]+'</span><strong>'+r[1]+'</strong></article>';}).join("");
    var rows = machines.map(function(m,index){
      var r=records[index],life=clamp(r.remaining/m.life*100,3,100);
      return '<div class="asset-row"><div class="asset-name"><strong>' + m.tag + ' · ' + m.name + '</strong><small>' + m.model + ' · installed age ' + m.age + ' years</small></div><span class="health ' + r.risk + '">' + r.health + '%</span><div><strong style="font:800 8px var(--mono)">' + fmt(r.remaining,1) + ' years</strong><div class="life-bar ' + r.risk + '"><i style="width:' + life + '%"></i></div></div><span class="asset-signal">' + r.metric.primary + '</span><div class="asset-action"><strong>' + r.action + '</strong>Vibration ' + r.metric.vibration + ' · bearing ' + r.metric.temp + ' · load ' + r.metric.load + '</div></div>';
    }).join("");
    $("maintenanceHost").innerHTML = pageHeading("CONDITION MONITORING / ASSET LIFE","Asset maintenance","Modeled remaining useful life, condition signals, abnormal-energy indicators and service planning for every line asset.","9 KRONES ASSETS") + '<div class="maintenance-summary">' + summary + '</div><article class="panel asset-table"><div class="asset-row header"><span>Machine</span><span>Health</span><span>Remaining useful life</span><span>Primary signal</span><span>Recommended action</span></div>' + rows + '</article><div class="source-note">Health scores, service intervals and replacement provisions are simulated. Actual maintenance decisions require OEM documentation, CMMS history, qualified inspection and site risk assessment.</div>';
  }

  function financeSeries(days){
    var p=state.product,plant=state.plant,key=plant.key+"|"+p.id;
    if(state.financeKey!==key || state.financeLedger.length!==30){
      var rand=makeRandom(hashString(key+"|GLOBALXPERTS-30D-DEMO")),ledger=[];
      for(var i=0;i<30;i++){
        var weekdayFactor=(i%7===5||i%7===6)?.93:1;
        var utilization=clamp((plant.utilization+(rand()-.5)*.075)*weekdayFactor,.52,.95);
        var speed=Math.min(plant.capacity,p.size.indexOf("250")>=0?60000:p.size.indexOf("1 L")>=0?44000:52000);
        var bottles=speed*(19.2+rand()*.8)*utilization;
        var cases=bottles/p.casePack;
        var revenue=cases*p.caseValue*(.975+rand()*.05);
        var isWater=p.brix<.5&&p.co2===0,isJuice=p.family.indexOf("Fruit")>=0;
        var concentrate=revenue*(isWater?.05:isJuice?.28:.21);
        var sweetener=revenue*(isWater?0:isJuice?.055:.09);
        var packaging=revenue*((isWater?.43:isJuice?.25:.235)+(rand()-.5)*.012);
        var energyKwh=(bottles/1000)*(15.5+rand()*3.2);
        var electricity=energyKwh*8.6;
        var water=revenue*.022;
        var labor=revenue*.048;
        var maintenance=revenue*(.033+rand()*.006);
        var logistics=revenue*.065;
        var qualityLoss=revenue*(.007+rand()*.005);
        var cost=concentrate+sweetener+packaging+electricity+water+labor+maintenance+logistics+qualityLoss;
        ledger.push({revenue:revenue,cost:cost,profit:revenue-cost,cases:cases,energy:energyKwh,utilization:utilization,concentrate:concentrate,sweetener:sweetener,packaging:packaging,electricity:electricity,water:water,labor:labor,maintenance:maintenance,logistics:logistics,qualityLoss:qualityLoss});
      }
      state.financeLedger=ledger;state.financeKey=key;
    }
    var data=state.financeLedger.slice(30-days).map(function(day){return Object.assign({},day);});
    var latest=data[data.length-1],operatingFactor=clamp(state.telemetry.oee/88,.72,1.06);
    latest.revenue*=operatingFactor;latest.cases*=operatingFactor;
    latest.qualityLoss+=latest.revenue*Math.max(0,state.telemetry.reject-.7)/100;
    if(state.faults.length){latest.maintenance*=1.08;latest.qualityLoss*=1.15;}
    latest.cost=latest.concentrate+latest.sweetener+latest.packaging+latest.electricity+latest.water+latest.labor+latest.maintenance+latest.logistics+latest.qualityLoss;
    latest.profit=latest.revenue-latest.cost;
    return data;
  }

  function renderCost(){
    var days=state.financeRange,data=financeSeries(days),latest=data[data.length-1];
    var total=function(k){return data.reduce(function(s,d){return s+d[k];},0);};
    var periodRevenue=total("revenue"),periodCost=total("cost"),periodProfit=total("profit"),periodCases=total("cases"),margin=periodProfit/periodRevenue*100;
    var kpis=[
      [days+"-day revenue",money(periodRevenue),"Selected-period realization"],
      [days+"-day operating cost",money(periodCost),"Selected-period plant-gate cost"],
      [days+"-day net profit",money(periodProfit),"Revenue less modeled cost"],
      ["Net profit margin",fmt(margin,1)+"%","Selected-period contribution"],
      ["Average daily profit",money(periodProfit/days),"Comparable daily run rate"],
      ["Cost per case","₹"+fmt(periodCost/Math.max(1,periodCases),2),"Good-equivalent cases"]
    ].map(function(r,i){return '<article class="kpi"><span>'+r[0]+'</span><strong class="'+(i===2||i===3||i===4?"good":"")+'">'+r[1]+'</strong><small>'+r[2]+'</small></article>';}).join("");
    var all=data.reduce(function(a,d){a.push(d.revenue,d.cost,d.profit);return a;},[]),lo=0,hi=Math.max.apply(null,all)*1.08;
    var revenuePts=points(data.map(function(d){return d.revenue;}),760,230,lo,hi);
    var costPts=points(data.map(function(d){return d.cost;}),760,230,lo,hi);
    var profitPts=points(data.map(function(d){return d.profit;}),760,230,lo,hi);
    var breakdown=[["Concentrate / ingredients",latest.concentrate],["Sweetener",latest.sweetener],["PET, caps, labels & packs",latest.packaging],["Electricity",latest.electricity],["Water & wastewater",latest.water],["Labor & operations",latest.labor],["Maintenance provision",latest.maintenance],["Plant-gate logistics",latest.logistics],["Quality & material loss",latest.qualityLoss]];
    var maxCost=Math.max.apply(null,breakdown.map(function(b){return b[1];}));
    var rows=breakdown.map(function(b){return '<div class="breakdown-row"><span>'+b[0]+'</span><div class="breakdown-bar"><i style="width:'+clamp(b[1]/maxCost*100,2,100)+'%"></i></div><strong>'+money(b[1])+'</strong></div>';}).join("");
    $("costHost").innerHTML = pageHeading("MANAGEMENT / UNIT ECONOMICS","Cost & profit analysis","Dynamic plant-gate economics tied to SKU, throughput, utilization, energy, rejects, downtime and material consumption.","MANAGEMENT SIMULATION") + '<article class="panel panel-pad"><div class="cost-toolbar"><div><h3>' + state.plant.city + ' · Line 01 financial model</h3><p>Illustrative production contribution, not company financial reporting</p></div><div class="range-buttons"><button class="range-btn '+(days===7?"active":"")+'" data-range="7">7D</button><button class="range-btn '+(days===14?"active":"")+'" data-range="14">14D</button><button class="range-btn '+(days===30?"active":"")+'" data-range="30">30D</button></div></div><div class="kpi-grid" style="margin-top:13px">'+kpis+'</div><div class="cost-grid"><article class="panel chart-card"><div class="chart-toolbar"><div><h3>Daily revenue, cost and profit</h3><p>'+days+'-day simulated series · same reconciled 30-day ledger</p></div><div class="legend"><span><i style="background:#159879"></i>Revenue</span><span><i style="background:#c8404d"></i>Cost</span><span><i style="background:#166bb0"></i>Profit</span></div></div><svg class="finance-chart" viewBox="0 0 800 270" role="img" aria-label="Revenue, cost and profit trend"><line class="gridline" x1="20" y1="20" x2="780" y2="20"/><line class="gridline" x1="20" y1="77" x2="780" y2="77"/><line class="gridline" x1="20" y1="135" x2="780" y2="135"/><line class="gridline" x1="20" y1="192" x2="780" y2="192"/><line class="gridline" x1="20" y1="250" x2="780" y2="250"/><g transform="translate(20 20)"><polyline style="fill:none;stroke:#159879;stroke-width:2.5" points="'+revenuePts+'"/><polyline style="fill:none;stroke:#c8404d;stroke-width:2.5" points="'+costPts+'"/><polyline style="fill:none;stroke:#166bb0;stroke-width:2.5" points="'+profitPts+'"/></g><text class="chart-label" x="20" y="265">Day 1</text><text class="chart-label" x="735" y="265">Day '+days+'</text></svg></article><aside class="panel breakdown-card"><div class="panel-head"><div><h3>Latest daily cost structure</h3><p>'+state.product.name+' · '+state.product.size+'</p></div></div>'+rows+'<div class="profit-total"><span>Net daily profit</span><strong>'+money(latest.profit)+'</strong></div></aside></div><div class="cost-note">7D and 14D are nested subsets of the same 30-day ledger, so period totals scale with elapsed days while daily rates remain comparable. The simulation includes net case realization, ingredients, packaging, electricity at ₹8.60/kWh, water, labor, maintenance, logistics and quality losses; it is not Varun Beverages financial data.</div></article>';
  }

  function openAi(machineKey){
    var machine=currentMachine(machineKey),fault=currentFaultFor(machineKey);
    if(!machine) return;
    var pointsList=fault&&fault.suggestions?fault.suggestions:genericSuggestions(machine,stateFor(machineKey));
    state.aiPoints=pointsList;
    state.aiToken+=1;
    var token=state.aiToken;
    $("aiDialogTitle").textContent=machine.tag+" · AI-suggested preventive measures";
    $("aiDialogSubtitle").textContent=machine.name+" · "+machine.model;
    var meta=packml[stateFor(machineKey)];
    var metric=machineMetrics(machine,machines.indexOf(machine));
    $("aiDialogBody").innerHTML='<div class="safety-banner"><strong>Safety first</strong><span>Demonstration guidance only. Follow plant SOPs, permit-to-work, lockout/tagout, food-safety controls and the applicable Krones manual. A qualified operator must validate every field action.</span></div><section class="ai-panel"><div class="ai-head"><div class="ai-title"><span class="ai-mark">AI</span><div><h4>AI-suggested preventive measures</h4><p>Generated from the simulated first-out diagnostic, PackML state, condition signals and line context.</p></div></div><span class="ai-context">'+(fault?fault.code:"MANUAL")+' · PML '+meta.value+' '+meta.label+'</span></div><div class="ai-generation"><div id="aiThinking" class="thinking"><i></i><i></i><i></i><span>Reviewing machine condition</span></div><button class="ai-show-all" type="button">Show all</button></div><ol id="aiList" class="ai-list" aria-live="polite"></ol><div class="advisory">Evidence considered: '+machine.signal+' '+metric.primary+', vibration '+metric.vibration+', power '+metric.load+'. AI guidance is advisory and does not clear an interlock or authorize a restart.</div></section><div class="source-note"><strong>Supporting response:</strong> '+(fault?fault.effect:"Use first-out fault history, qualified inspection and a supervised restart trial.")+'</div>';
    $("aiDialog").classList.add("open");
    document.body.style.overflow="hidden";
    $("closeDialog").focus();
    if(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches){ showAllAi(); return; }
    setTimeout(function(){ typeAiPoint(0,token); },480);
  }

  function typeAiPoint(index,token){
    if(token!==state.aiToken) return;
    var list=$("aiList");
    if(!list || index>=state.aiPoints.length){
      if($("aiThinking")) $("aiThinking").hidden=true;
      var button=document.querySelector(".ai-show-all"); if(button) button.hidden=true;
      return;
    }
    var li=document.createElement("li");
    li.innerHTML='<span class="ai-number">'+(index+1)+'</span><span class="ai-text"></span><i class="cursor" aria-hidden="true"></i>';
    list.appendChild(li);
    var target=li.querySelector(".ai-text"),text=state.aiPoints[index],position=0;
    var next=function(){
      if(token!==state.aiToken) return;
      position=Math.min(text.length,position+3);
      target.textContent=text.slice(0,position);
      if(position<text.length) setTimeout(next,11);
      else{ li.querySelector(".cursor").remove(); setTimeout(function(){typeAiPoint(index+1,token);},160); }
    };
    next();
  }

  function showAllAi(){
    state.aiToken+=1;
    if($("aiThinking")) $("aiThinking").hidden=true;
    var button=document.querySelector(".ai-show-all"); if(button) button.hidden=true;
    var list=$("aiList");
    if(list) list.innerHTML=state.aiPoints.map(function(p,i){return '<li><span class="ai-number">'+(i+1)+'</span><span>'+p+'</span></li>';}).join("");
  }
  function closeAi(){ state.aiToken+=1; $("aiDialog").classList.remove("open"); document.body.style.overflow=""; }

  function renderCurrent(){
    if(state.page==="network"){ renderNetwork(); return; }
    if(!state.plant){ navigate("network"); return; }
    if(state.page==="overview") renderOverview();
    if(state.page==="equipment") renderEquipment();
    if(state.page==="quality") renderQuality();
    if(state.page==="trends") renderTrends();
    if(state.page==="alarms") renderAlarms();
    if(state.page==="maintenance") renderMaintenance();
    if(state.page==="cost") renderCost();
  }

  function init(){
    fillProductSelect();
    installEvents();
    state.telemetry.speed=0;
    logEvent("Beverage production demonstration initialized","info");
    var initial=location.hash.replace("#","");
    renderNetwork();
    navigate(initial && initial!=="network" ? "network" : "network");
    updateHeader();
    setInterval(simulate,1000);
  }

  init();
})();

const $ = id => document.getElementById(id);
const pages = {
  resumen: "Resumen operativo",
  agua: "Captación de agua",
  fertirrigacion: "Fertirrigación",
  energia: "Energía del sistema",
  riego: "Riego por goteo",
  sensores: "Sensores",
  historial: "Historial de eventos",
  configuracion: "Configuración"
};
const config = {
  capacity: 20,
  rate: 20 / 12,
  threshold: 42,
  doseA: 4,
  doseB: 4,
  fastHoursPerTick: 0.33,
  realtimeHoursPerTick: 1 / 1800
};
const state = {
  liters: 8.6,
  produced: 8.6,
  used: 0,
  cycleHours: 5.16,
  cycles: 0,
  ambient: 78,
  temperature: 27.3,
  ph: 6.3,
  ec: 1.2,
  soil: 48,
  solarW: 68,
  energyToday: 0.92,
  voltage: 25.6,
  battery1: 92,
  battery2: 90,
  capture: true,
  irrigation: false,
  fertigation: false,
  fast: true,
  nutrientA: 100,
  nutrientB: 100,
  doseAppliedA: 0,
  doseAppliedB: 0,
  logs: []
};
let plot = [
  {h:0, l:0},{h:1.2,l:2.0},{h:2.5,l:4.2},{h:3.6,l:6.0},{h:5.16,l:8.6}
];

function clamp(n,min,max){ return Math.max(min,Math.min(max,n)); }
function now(){ return new Intl.DateTimeFormat("es-MX",{hour:"2-digit",minute:"2-digit",second:"2-digit"}).format(new Date()); }
function liters(n){ return `${n.toFixed(1)} L`; }
function showToast(msg){
  $("toast").textContent = msg; $("toast").classList.add("show");
  clearTimeout(showToast.t); showToast.t=setTimeout(()=>$("toast").classList.remove("show"),2600);
}
function addLog(module,event,type="log-good"){
  state.logs.unshift({time:now(),module,event,type});
  state.logs = state.logs.slice(0,20);
  renderLogs();
}
function renderLogs(){
  const rows = state.logs.map(x=>`<tr><td>${x.time}</td><td>${x.module}</td><td>${x.event}</td><td class="${x.type}">${x.type==="log-stop"?"Detenido":x.type==="log-info"?"Registro":"Correcto"}</td></tr>`).join("");
  $("fullEvents").innerHTML = rows;
  $("summaryEvents").innerHTML = state.logs.slice(0,5).map(x=>`<tr><td>${x.time}</td><td>${x.event}</td><td class="${x.type}">●</td></tr>`).join("");
}
function activatePage(id){
  document.querySelectorAll(".page").forEach(p=>p.classList.toggle("active",p.id===id));
  document.querySelectorAll(".nav-button").forEach(b=>b.classList.toggle("active",b.dataset.page===id));
  $("pageName").textContent = pages[id];
  $("sidebar").classList.remove("open");
}
document.querySelectorAll("[data-page]").forEach(btn=>btn.addEventListener("click",()=>activatePage(btn.dataset.page)));
$("menuButton").addEventListener("click",()=>$("sidebar").classList.toggle("open"));

function statusTransition(){
  if (state.liters >= config.capacity && state.capture) {
    state.liters = config.capacity;
    state.capture = false;
    state.cycles += 1;
    addLog("Captación","Tanque lleno (20.0 L). Condensador y conversor detenidos automáticamente.","log-stop");
    showToast("Ciclo completado: depósito lleno y captación detenida.");
  }
  if (!state.capture && state.liters < 19.2) {
    state.capture = true;
    state.produced = state.liters;
    state.cycleHours = 0;
    plot = [{h:0,l:state.liters}];
    addLog("Captación","Nuevo ciclo iniciado al descender el nivel del depósito.","log-good");
  }
}
function beginIrrigation(manual=true){
  if (state.liters < 1.2) { showToast("Nivel insuficiente para iniciar riego."); return; }
  if (state.irrigation) {
    state.irrigation = false; state.fertigation = false;
    addLog("Riego",`Riego detenido. Agua aplicada: ${liters(state.used)}.`,"log-info");
    return;
  }
  state.irrigation = true; state.fertigation = true; state.used = 0;
  addLog("Riego", manual ? "Riego y fertirrigación iniciados desde el panel." : "Riego activado automáticamente por humedad baja.","log-good");
  showToast("Riego por goteo y fertirrigación activados.");
}
function tick(){
  const dt = state.fast ? config.fastHoursPerTick : config.realtimeHoursPerTick;
  state.ambient = clamp(state.ambient + (Math.random()-.5)*.9,72,84);
  state.temperature = clamp(state.temperature + (Math.random()-.5)*.16,25.5,31);
  state.solarW = clamp(state.solarW + (Math.random()-.5)*3,48,92);
  state.voltage = clamp(state.voltage + (Math.random()-.5)*.14,24.4,26.4);
  if(state.capture){
    const gained = config.rate * dt;
    state.liters += gained;
    state.produced += gained;
    state.cycleHours += dt;
    state.energyToday += .005;
    state.battery1 = clamp(state.battery1 + (Math.random()-.65)*.12,76,98);
    state.battery2 = clamp(state.battery2 + (Math.random()-.65)*.12,76,98);
  }
  if(state.irrigation){
    const applied = state.fast ? .22 : .02;
    state.liters -= applied; state.used += applied;
    state.soil += state.fast ? .8 : .08;
    state.nutrientA -= (applied*config.doseA)/10;
    state.nutrientB -= (applied*config.doseB)/10;
    state.doseAppliedA += applied*config.doseA;
    state.doseAppliedB += applied*config.doseB;
    state.ec = clamp(state.ec + (Math.random()-.42)*.03,1.15,1.35);
    if(state.soil >= 58 || state.liters <= .8) {
      state.irrigation=false; state.fertigation=false;
      addLog("Riego",`Aplicación finalizada. Consumo: ${liters(state.used)}; dosis: ${state.doseAppliedA.toFixed(0)} mL A + ${state.doseAppliedB.toFixed(0)} mL B.`,"log-info");
    }
  } else {
    state.soil = clamp(state.soil - (state.fast ? .05 : .003),39,65);
    if(state.soil <= config.threshold && state.liters >= 2) beginIrrigation(false);
  }
  state.liters = clamp(state.liters,0,config.capacity);
  statusTransition();
  plot.push({h:Math.min(12,state.cycleHours),l:state.liters});
  if(plot.length>18) plot.shift();
  render();
}
function graphPath(areaId,lineId){
  const coords = plot.map(p=>{
    const x=40 + (p.h/12)*400;
    const y=178 - (p.l/20)*150;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  if(!coords.length) return;
  $(lineId).setAttribute("points",coords.join(" "));
  const first=coords[0].split(",")[0], last=coords.at(-1).split(",")[0];
  $(areaId).setAttribute("d",`M ${coords.join(" L ")} L ${last},178 L ${first},178 Z`);
}
function renderSensors(){
  const data = [
    ["Humedad ambiental",`${state.ambient.toFixed(0)}%`,state.ambient,"Captación disponible"],
    ["Temperatura ambiente",`${state.temperature.toFixed(1)} °C`,state.temperature*3,"Condición operativa"],
    ["Humedad del suelo",`${state.soil.toFixed(0)}%`,state.soil,"Umbral de riego: "+config.threshold+"%"],
    ["pH del suelo",state.ph.toFixed(1),state.ph*14,"Objetivo: 6.0 – 6.5"],
    ["Conductividad EC",`${state.ec.toFixed(2)} mS/cm`,state.ec*70,"Objetivo: 1.2 mS/cm"],
    ["Nivel depósito",liters(state.liters),state.liters*5,"Máximo: 20 L"]
  ];
  $("sensorGrid").innerHTML=data.map(d=>`<article class="panel sensor-item"><span>${d[0]}</span><strong>${d[1]}</strong><div class="line"><i style="width:${Math.min(d[2],100)}%"></i></div><p>${d[3]}</p></article>`).join("");
}
function render(){
  const pct=(state.liters/config.capacity)*100;
  const full=state.liters>=19.99;
  const remaining=(config.capacity-state.liters)/config.rate;
  const rh=Math.floor(Math.max(0,remaining)), rm=Math.round((remaining-rh)*60);
  const captureStatus = full ? "COMPLETADO" : "CAPTANDO";
  $("clock").textContent=now();
  $("ambientCard").textContent=`${state.ambient.toFixed(0)}%`;
  $("waterCard").textContent=liters(state.liters); $("waterCardSub").textContent=`de 20 L (${pct.toFixed(0)}%)`;
  $("producedCard").textContent=liters(Math.min(state.produced,20));
  $("cycleCard").textContent=captureStatus; $("cycleSub").textContent=full?"Sistema detenido (tanque lleno)":"Condensador activo";
  $("remainingCard").textContent=full?"En espera":`${rh} h ${String(rm).padStart(2,"0")} min`;
  $("tankLiquid").style.height=`${pct}%`; $("tankValue").textContent=liters(state.liters); $("tankPercent").textContent=`${pct.toFixed(0)}%`;
  $("tankReading").textContent=liters(state.liters); $("tankReadingPercent").textContent=`${pct.toFixed(0)}%`; $("levelProtection").textContent=full?"Detención ejecutada":"Disponible";
  $("tankPill").className=`pill ${full?"full":"active"}`; $("tankPill").textContent=full?"Tanque lleno":"Captando";
  $("condenserModule").className=`module ${state.capture?"on":"off"}`; $("condenserLabel").textContent=state.capture?"Operando":"Detenido";
  $("condArrow").className=`arrow ${state.capture?"on":"off"}`; $("depositLabel").textContent=liters(state.liters);
  $("fertiModule").className=`module ${state.fertigation?"on":"off"}`; $("fertiFlowLabel").textContent=state.fertigation?"Dosificando":"Inactiva";
  $("fertiArrow").className=`arrow ${state.fertigation?"on":"off"}`; $("irrigationModule").className=`module ${state.irrigation?"on":"off"}`;
  $("irrigationFlowLabel").textContent=state.irrigation?"Aplicando":"En espera"; $("irrigationArrow").className=`arrow ${state.irrigation?"on":"off"}`;
  $("systemMessage").textContent=full ? "El depósito alcanzó 20 L; la captación se detuvo automáticamente. Al utilizar agua comenzará un nuevo ciclo." : state.irrigation ? "La captación continúa mientras el sistema aplica agua y nutrientes por goteo." : "El condensador obtiene humedad del ambiente y almacena agua para el siguiente riego.";
  $("solarPower").textContent=`${state.solarW.toFixed(0)} W`; $("dailyEnergy").textContent=`${state.energyToday.toFixed(2)} kWh`; $("voltage").textContent=`${state.voltage.toFixed(1)} V`; $("batteryAvg").textContent=`${((state.battery1+state.battery2)/2).toFixed(0)}%`;
  $("fertiStatusPill").className=`pill ${state.fertigation?"active":"waiting"}`; $("fertiStatusPill").textContent=state.fertigation?"Dosificando":"Inactiva";
  $("nutrientA").textContent=`${Math.max(0,state.nutrientA).toFixed(0)}%`; $("nutrientB").textContent=`${Math.max(0,state.nutrientB).toFixed(0)}%`; $("barA").style.width=`${state.nutrientA}%`; $("barB").style.width=`${state.nutrientB}%`;
  $("irrigationPill").className=`pill ${state.irrigation?"active":"waiting"}`; $("irrigationPill").textContent=state.irrigation?"Activo":"Inactivo"; $("irrigationText").textContent=state.irrigation?"Riego en operación":"Sistema en espera"; $("irrigationDetail").textContent=state.irrigation?"Agua captada y nutrientes se aplican a la raíz.":`Se activará cuando la humedad baje a ${config.threshold}%.`;
  $("soilReading").textContent=`${state.soil.toFixed(0)}%`; $("tempReading").textContent=`${state.temperature.toFixed(1)} °C`; $("phReading").textContent=state.ph.toFixed(1); $("ecReading").textContent=`${state.ec.toFixed(2)} mS/cm`; $("flowReading").textContent=state.irrigation?"0.8 L/min":"0.0 L/min";
  $("reportProduced").textContent=`${Math.min(state.produced,20).toFixed(1)} L / 20 L`; $("reportUsed").textContent=liters(state.used); $("reportCycles").textContent=state.cycles; $("reportDose").textContent=`${(state.doseAppliedA+state.doseAppliedB).toFixed(0)} mL`; $("reportEnergy").textContent=state.capture?"Operando":"En espera"; $("efficiency").textContent=`${state.irrigation?"98":"96"}%`;
  $("overallRing").className=`status-ring ${full?"stop":""}`; $("overallText").className=full?"stop":""; $("overallText").textContent=full?"EN ESPERA":"OPERANDO"; $("overallSub").textContent=full?"Tanque lleno; captación detenida":"Captación activa y control conectado";
  $("horizontalLiquid").style.width=`${pct}%`; $("horizontalLabel").textContent=`${state.liters.toFixed(1)} L / 20 L`; $("waterStatePill").className=`pill ${full?"full":"active"}`; $("waterStatePill").textContent=full?"Depósito lleno":"Captando"; $("waterTimeLeft").textContent=full?"Ciclo terminado":`${rh} h ${String(rm).padStart(2,"0")} min`; $("automaticStop").textContent=full?"Ejecutado":"Preparado"; $("fillStep").className=full?"done":"current"; $("stopStep").className=full?"current":""; $("restartStep").className=(!state.capture&&state.irrigation)?"current":"";
  $("largeFertiPill").className=`pill ${state.fertigation?"active":"waiting"}`; $("largeFertiPill").textContent=state.fertigation?"Activa":"Inactiva"; $("fertiTankReading").textContent=liters(state.liters); $("venturiState").textContent=state.fertigation?"Dosificando":"En espera"; $("cropFertiState").textContent=state.fertigation?"Aplicando":"Sin aplicación"; $("fertiNotice").textContent=state.fertigation?"La dosificación se realiza junto con el caudal de riego: 4 mL/L de cada nutriente.":"La fertirrigación permanece inactiva mientras no exista una orden de riego."; $("tankA").textContent=`${state.nutrientA.toFixed(0)}%`; $("tankB").textContent=`${state.nutrientB.toFixed(0)}%`; $("tankABar").style.width=`${state.nutrientA}%`; $("tankBBar").style.width=`${state.nutrientB}%`; $("dosedA").textContent=`Aplicado: ${state.doseAppliedA.toFixed(0)} mL`; $("dosedB").textContent=`Aplicado: ${state.doseAppliedB.toFixed(0)} mL`;
  $("panelState").textContent=`${state.solarW.toFixed(0)} W`; $("converterBlock").className=`block ${state.capture?"active":"paused"}`; $("condenserBlock").className=`block ${state.capture?"active":"paused"}`; $("converterState").textContent=state.capture?"Encendido":"Detenido"; $("energyCaptureState").textContent=state.capture?"Captando":"Tanque lleno"; $("battery1").textContent=`${state.battery1.toFixed(0)}%`; $("battery2").textContent=`${state.battery2.toFixed(0)}%`; $("battery1Bar").style.width=`${state.battery1}%`; $("battery2Bar").style.width=`${state.battery2}%`;
  $("soilLarge").textContent=`${state.soil.toFixed(0)}%`; $("soilProgress").style.width=`${state.soil}%`; $("soilAction").textContent=state.irrigation?"Riego y fertirrigación en operación: la humedad se está recuperando.":"Humedad adecuada. El sistema permanece en espera."; $("pumpState").textContent=state.irrigation?"Encendida":"Apagada"; $("valveState").textContent=state.irrigation?"Abiertas":"Cerradas"; $("irrigationFlow").textContent=state.irrigation?"0.8 L/min":"0.0 L/min"; $("usedWater").textContent=liters(state.used); $("dripline").classList.toggle("active",state.irrigation); $("dripText").textContent=state.irrigation?"Goteo activo con dosificación de nutrientes.":"Goteo listo para activarse.";
  renderSensors(); graphPath("productionArea","productionLine"); graphPath("levelArea","levelLine");
}
$("presentationMode").addEventListener("click",()=>{
  state.fast=!state.fast;
  $("presentationMode").textContent=`Modo exposición: ${state.fast?"activo":"inactivo"}`;
  showToast(state.fast?"Visualización acelerada activada.":"Visualización en tiempo real activada.");
});
$("manualWater").addEventListener("click",()=>beginIrrigation(true));
$("irrigateButton").addEventListener("click",()=>beginIrrigation(true));
$("startFerti").addEventListener("click",()=>beginIrrigation(true));
$("resetCycle").addEventListener("click",()=>{
  state.liters=0; state.produced=0; state.used=0; state.cycleHours=0; state.capture=true; state.irrigation=false; state.fertigation=false;
  plot=[{h:0,l:0}]; addLog("Ciclo","Depósito vaciado; nuevo ciclo de captación iniciado.","log-good"); render(); showToast("Nuevo ciclo iniciado.");
});
$("clearLog").addEventListener("click",()=>{state.logs=[];addLog("Sistema","Registro de eventos reiniciado.","log-info");});
$("settingsForm").addEventListener("submit",e=>{
  e.preventDefault(); config.threshold=Number($("thresholdInput").value); config.doseA=Number($("doseAInput").value); config.doseB=Number($("doseBInput").value);
  addLog("Configuración","Parámetros operativos actualizados desde el panel.","log-info"); showToast("Ajustes guardados."); render();
});
addLog("Sistema","Panel conectado. Módulos disponibles.","log-good");
addLog("Captación","Condensador operando; agua acumulándose en el depósito.","log-good");
render();
setInterval(tick,1800);

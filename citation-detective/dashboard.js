(function () {
  const colors = { confirmed:"var(--green)", partial:"var(--amber)", hallucinated:"var(--coral)" };
  const labels = { confirmed:"Confirmed", partial:"Partly confirmed", hallucinated:"Hallucinated" };
  const $ = s => document.querySelector(s);
  $("#refreshBtn").addEventListener("click", load);
  window.renderCitationDashboard = data => { render(data); cleanupJsonp(); };
  load();

  function load() {
    $("#refreshBtn").disabled=true; $("#dataNote").textContent="Loading data…";
    const url=window.CITATION_DETECTIVE_CONFIG.appsScriptUrl;
    if (!url) { const rows=JSON.parse(localStorage.getItem("citationDetectiveRows")||"[]"); render(aggregate(rows)); $("#dataNote").textContent="Demo mode — data is stored only in this browser. Configure Apps Script to collect results from the whole group."; return; }
    cleanupJsonp(); const script=document.createElement("script"); script.id="dashboardJsonp"; script.src=`${url}?callback=renderCitationDashboard&t=${Date.now()}`; script.onerror=()=>{$("#dataNote").textContent="Could not load the data. Check the Apps Script URL and permissions."; $("#refreshBtn").disabled=false;}; document.body.appendChild(script);
  }
  function render(data) {
    $("#refreshBtn").disabled=false; $("#dataNote").textContent=`Updated: ${new Date().toLocaleString("en-GB")}`;
    $("#peopleCount").textContent=data.people||0; $("#averageTime").textContent=formatTime(data.averageSeconds||0); $("#citationCount").textContent=data.totalCitations||0;
    drawBar($("#overallBar"),data.overall); drawLegend(data.overall); $("#totalLabel").textContent=`n = ${data.totalCitations||0}`; drawEngines(data.byEngine||[]);
  }
  function drawBar(el, counts) { el.innerHTML=""; const total=sum(counts); Object.keys(labels).forEach(k=>{const seg=document.createElement("span"); const pct=total?counts[k]/total*100:0; seg.style.cssText=`width:${pct}%;background:${colors[k]}`; seg.title=`${labels[k]}: ${counts[k]||0} (${Math.round(pct)}%)`; el.appendChild(seg);}); }
  function drawLegend(counts) { const total=sum(counts); $("#overallLegend").innerHTML=Object.keys(labels).map(k=>`<div><i style="background:${colors[k]}"></i><span>${labels[k]}</span><b>${total?Math.round((counts[k]||0)/total*100):0}%</b><small>${counts[k]||0}</small></div>`).join(""); }
  function drawEngines(rows) { const el=$("#engineTable"); if(!rows.length){el.innerHTML='<p class="empty">No results from the last 3 months.</p>';return;} el.innerHTML=rows.map(r=>{const t=sum(r);return `<div class="engine-row"><div class="engine-meta"><strong>${escapeHtml(r.engine)}</strong><span>${r.people} participant${r.people===1?'':'s'} · ${t} citations</span></div><div class="mini-bar">${Object.keys(labels).map(k=>`<span style="width:${t?r[k]/t*100:0}%;background:${colors[k]}"></span>`).join("")}</div><div class="engine-values">${Object.keys(labels).map(k=>`<span>${t?Math.round(r[k]/t*100):0}%</span>`).join("")}</div></div>`}).join(""); }
  function aggregate(rows) { const since=new Date(); since.setMonth(since.getMonth()-3); const recent=rows.filter(r=>new Date(r.timestamp)>=since), overall={confirmed:0,partial:0,hallucinated:0}, engines={}; let duration=0; recent.forEach(r=>{duration+=Number(r.durationSeconds)||0; const e=engines[r.aiEngine]||(engines[r.aiEngine]={engine:r.aiEngine,people:0,confirmed:0,partial:0,hallucinated:0});e.people++;(r.results||[]).forEach(x=>{if(overall[x.verdict]!==undefined){overall[x.verdict]++;e[x.verdict]++;}})}); return {people:recent.length,averageSeconds:recent.length?duration/recent.length:0,totalCitations:sum(overall),overall,byEngine:Object.values(engines)}; }
  function sum(o){return (o.confirmed||0)+(o.partial||0)+(o.hallucinated||0)} function formatTime(s){if(!s)return"—";return `${Math.floor(s/60)} min ${Math.round(s%60)} sec`} function cleanupJsonp(){document.querySelector("#dashboardJsonp")?.remove()} function escapeHtml(s){return String(s||"").replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]))}
})();

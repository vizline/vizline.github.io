(function () {
  const $ = (s) => document.querySelector(s);
  const list = $("#thesisList");
  const state = { selected: null, citations: [], startedAt: Date.now() };
  const shuffled = [...window.RESEARCH_TOPICS].sort(() => Math.random() - .5).slice(0, 5);

  shuffled.forEach((item, i) => {
    const label = document.createElement("label");
    label.className = "thesis-card";
    label.innerHTML = `<input type="radio" name="thesis" value="${i}"><span class="choice-letter">${String.fromCharCode(65+i)}</span><span>${escapeHtml(item.thesis)}</span>`;
    label.querySelector("input").addEventListener("change", () => {
      state.selected = item;
      document.querySelectorAll(".thesis-card").forEach(c => c.classList.remove("selected"));
      label.classList.add("selected"); $("#chooseBtn").disabled = false;
    });
    list.appendChild(label);
  });

  $("#chooseBtn").addEventListener("click", () => {
    $("#promptText").textContent = `Find 5 peer-reviewed academic articles that provide evidence supporting the following thesis: “${state.selected.thesis}” Provide complete bibliographic citations, including authors, year, title, journal, volume, page numbers, and DOI (if available).`;
    show("prompt");
  });
  $("#copyBtn").addEventListener("click", async (e) => {
    await navigator.clipboard.writeText($("#promptText").textContent);
    e.target.textContent = "Copied"; setTimeout(() => e.target.textContent = "Copy prompt", 1600);
  });
  $("#citationsRaw").addEventListener("input", e => $("#verifyBtn").disabled = e.target.value.trim().length < 20);
  $("#verifyBtn").addEventListener("click", () => {
    state.citations = parseCitations($("#citationsRaw").value);
    renderCitations(); show("verify");
  });
  document.querySelectorAll("[data-back]").forEach(b => b.addEventListener("click", () => show(b.dataset.back)));

  $("#verificationForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const results = [...document.querySelectorAll(".citation-card")].map((card, i) => ({
      citation: card.querySelector("textarea").value,
      verdict: card.querySelector("input:checked")?.value || ""
    }));
    if (results.some(r => !r.verdict)) { $("#submitStatus").textContent = "Please assess all five citations."; return; }
    const payload = { timestamp: new Date().toISOString(), thesis: state.selected.thesis, aiEngine: $("#aiEngine").value, verificationTool: $("#verificationTool").value, durationSeconds: Math.round((Date.now()-state.startedAt)/1000), results };
    if (!payload.aiEngine) { $("#submitStatus").textContent = "Choose the AI model you used."; return; }
    const url = window.CITATION_DETECTIVE_CONFIG.appsScriptUrl;
    $("#submitStatus").textContent = "Saving…";
    try {
      if (url) await fetch(url, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(payload) });
      else saveLocal(payload);
      location.href = "dashboard.html";
    } catch (_) { $("#submitStatus").textContent = "Could not save the result. Check the Apps Script configuration."; }
  });

  function renderCitations() {
    const wrap = $("#citationCards"); wrap.innerHTML = "";
    state.citations.forEach((citation, i) => {
      const el = document.createElement("article"); el.className = "citation-card";
      el.innerHTML = `<div class="citation-number">${i+1}</div><div class="citation-content"><label class="sr-only" for="citation-${i}">Citation ${i+1}</label><textarea id="citation-${i}" rows="3">${escapeHtml(citation)}</textarea><fieldset><legend>What did your verification show?</legend>${option(i,"confirmed","The article exists and all details are correct","Confirmed")}${option(i,"partial","The article exists, but some details are incorrect","Partly confirmed")}${option(i,"hallucinated","No such article exists","Hallucinated")}</fieldset></div>`;
      wrap.appendChild(el);
    });
  }
  function option(i, value, title, short) { return `<label class="verdict"><input required type="radio" name="verdict-${i}" value="${value}"><span><b>${short}</b><small>${title}</small></span></label>`; }
  function parseCitations(text) {
    let parts = text.trim().split(/\n\s*\n|\n(?=\s*(?:[1-5][.)]|[-•]))/).map(s => s.replace(/^\s*(?:[1-5][.)]|[-•])\s*/, "").trim()).filter(Boolean);
    if (parts.length < 5) parts = text.split(/\n/).map(s => s.replace(/^\s*(?:[1-5][.)]|[-•])\s*/, "").trim()).filter(Boolean);
    while (parts.length < 5) parts.push("");
    return [...parts.slice(0,4), parts.slice(4).join(" ")];
  }
  function show(name) { document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === `screen-${name}`)); const step={intro:1,prompt:2,verify:3}[name]; $("#progressFill").style.width=`${step/3*100}%`; scrollTo({top:0,behavior:"smooth"}); }
  function saveLocal(p) { const rows=JSON.parse(localStorage.getItem("citationDetectiveRows")||"[]"); rows.push(p); localStorage.setItem("citationDetectiveRows",JSON.stringify(rows)); }
  function escapeHtml(s) { return String(s).replace(/[&<>'"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;","'":"&#39;",'"':"&quot;"}[c])); }
})();

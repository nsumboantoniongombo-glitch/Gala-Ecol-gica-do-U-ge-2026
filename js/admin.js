(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const E = Store.esc, CATS = Store.CATS, GR = Store.GRUPOS, T = Store.titulo, fmt = n => n.toFixed(1).replace(".", ",") + "%";
  const TIT = { painel: "Painel", votacoes: "Votações", estat: "Estatística", result: "Resultados finais", extra: "Votos importados", gala: "Apresentar na Gala", part: "Participação", def: "Definições" };
  const catsDe = g => CATS.filter(c => c.grupo === g);
  let view = "painel", ctype = "horizontal", grp = "B", catSel = "arb_B", sigs = {}, charts = {}, busy = false;
  const reset = () => { sigs = {}; Object.values(charts).forEach(c => c.destroy()); charts = {}; };

  function gate() { const a = Store.auth(); $("#login").classList.toggle("d-none", a); $("#app").classList.toggle("d-none", !a); if (a) { go(view); tick(); } }
  $("#lf").addEventListener("submit", e => { e.preventDefault(); if (Store.login($("#le").value, $("#lp").value)) gate(); else $("#lerr").classList.remove("d-none"); });
  $("#sair").onclick = () => { Store.logout(); gate(); };
  $$(".side [data-v]").forEach(a => a.onclick = () => go(a.dataset.v));
  const V = () => ({ painel, votacoes, estat, result, extra, gala, part, def })[view];
  function go(v) { view = v; $("#tit").textContent = TIT[v]; $$("main section").forEach(s => s.classList.toggle("d-none", s.id !== "v-" + v)); $$(".side [data-v]").forEach(a => a.classList.toggle("on", a.dataset.v === v)); reset(); $("#grade").dataset.t = ""; if (v === "extra") extraInit(); V()(); }
  async function tick() {
    if (!Store.auth() || busy) return; busy = true;
    try { await Store.load(); } finally { busy = false; }
    const d = Store.dados();
    /* se já foi apurado e chegou voto novo (público ou importado), volta a somar automaticamente */
    const snap = Store.apuramento();
    if (snap && d.ok) { const esperado = Store.remote ? d.total + Store.totalExtra() : d.total; if (snap.votos !== esperado) apurarComSoma(); }
    $("#hora").textContent = d.ok ? new Date().toLocaleTimeString("pt-PT") : "sem ligação";
    $("#aviso").classList.toggle("d-none", d.ok && Store.remote);
    $("#aviso").innerHTML = !d.ok ? `<strong>Sem ligação ao Google Sheets.</strong> ${E(d.erro || "")}` : '<strong>Modo ensaio:</strong> dados fictícios e locais. Para receber os votos reais, preencha <code>ENDPOINT</code> em <code>js/config.js</code>.';
    if (view !== "extra" || true) V()();
  }
  setInterval(tick, Store.remote ? 5000 : 2000);

  /* gráficos */
  const cor = (i, n) => `hsl(${78 + i * (120 / Math.max(n, 1))} 42% ${30 + (i % 3) * 9}%)`;
  function cfgChart(type, labels, data, label) {
    const circ = type === "pie" || type === "doughnut", cols = labels.map((_, i) => cor(i, labels.length));
    const ds = { label: label || "Votos", data, backgroundColor: circ ? cols : (type === "line" || type === "radar" ? "rgba(31,107,61,.18)" : "#1f6b3d"), borderColor: circ ? "#fff" : "#17502e", borderWidth: circ ? 1 : 2, fill: type === "line" || type === "radar", tension: .3 };
    const o = { responsive: true, maintainAspectRatio: false, animation: { duration: 350 }, plugins: { legend: { display: circ, position: "right", labels: { boxWidth: 10, font: { size: 10 } } } } };
    if (type === "horizontal") o.indexAxis = "y";
    if (["horizontal", "bar", "line"].includes(type)) o.scales = { [type === "horizontal" ? "x" : "y"]: { beginAtZero: true, ticks: { precision: 0 } } };
    if (type === "radar") o.scales = { r: { beginAtZero: true, ticks: { precision: 0 } } };
    return { type: type === "horizontal" ? "bar" : type, data: { labels, datasets: [ds] }, options: o };
  }
  function draw(id, type, labels, data, label) {
    const s = type + JSON.stringify([labels, data]); if (sigs[id] === s) return; sigs[id] = s;
    if (charts[id]) charts[id].destroy(); const el = document.getElementById(id); if (el) charts[id] = new Chart(el, cfgChart(type, labels, data, label));
  }
  const kpi = (arr, cols) => arr.map(k => `<div class="${cols}"><div class="kpi"><small>${k[0]}</small><div class="n">${k[1]}</div></div></div>`).join("");
  const short = n => n.length > 34 ? n.slice(0, 32) + "…" : n;

  /* painel */
  function painel() {
    const d = Store.dados(), esc = new Set(); CATS.filter(c => c.tipo === "esc").forEach(c => Store.tally(c.id).forEach(i => esc.add(i.nome)));
    $("#kpis").innerHTML = kpi([["Respostas recebidas", d.total], ["Votos importados", Store.totalExtra()], ["Municípios (4 classes)", Object.values(Store.CLASSES).flat().length], ["Escolas", esc.size], ["Votações", CATS.length]], "col-6 col-lg");
    let acc = 0; draw("ch-tempo", "line", d.dias.l, d.dias.v.map(x => acc += x), "Respostas acumuladas");
    $("#ultimos").innerHTML = d.dias.l.map((l, i) => `<div class="res-row"><span>${l}</span><strong>${d.dias.v[i]} respostas</strong></div>`).reverse().slice(0, 8).join("") || '<div class="text-muted small">Ainda sem votos.</div>';
    $("#lideres").innerHTML = CATS.map(c => { const t = Store.tally(c.id); return `<tr><td>${E(T(c))}</td><td><strong>${E(Store.vencedor(t))}</strong></td><td class="text-end">${t[0] ? t[0].votos : 0}</td><td class="text-end">${t[0] ? fmt(t[0].pct) : "—"}</td></tr>`; }).join("");
  }

  /* votações */
  $("#grupos").innerHTML = GR.map(g => `<button class="btn btn-outline-gala ${g.id === grp ? "active" : ""}" data-g="${g.id}">${g.nome}</button>`).join("");
  $("#grupos").onclick = e => { const b = e.target.closest("[data-g]"); if (!b) return; grp = b.dataset.g; $$("#grupos button").forEach(x => x.classList.toggle("active", x === b)); reset(); $("#grade").dataset.t = ""; votacoes(); };
  $("#tipos").onclick = e => { const b = e.target.closest("[data-t]"); if (!b) return; ctype = b.dataset.t; $$("#tipos button").forEach(x => x.classList.toggle("active", x === b)); reset(); $("#grade").dataset.t = ""; votacoes(); };
  function votacoes() {
    const g = $("#grade"), cs = catsDe(grp), gi = GR.find(x => x.id === grp); $("#grupo-desc").textContent = gi.nome + ": " + gi.desc;
    if (g.dataset.t !== ctype + grp) { g.dataset.t = ctype + grp;
      g.innerHTML = cs.map(c => { const n = Store.tally(c.id).length, h = ctype === "horizontal" ? Math.max(180, n * 24 + 50) : (ctype === "pie" || ctype === "doughnut" ? Math.max(260, n * 20 + 60) : 300);
        return `<div class="col-xl-6"><div class="painel"><h3><i class="bi ${c.ic} me-1" style="color:var(--ouro)"></i>${E(T(c))}</h3><div class="cbox" style="height:${h}px"><canvas id="v-${c.id}"></canvas></div></div></div>`; }).join(""); }
    cs.forEach(c => { const t = Store.tally(c.id); draw("v-" + c.id, ctype, t.map(i => short(i.nome)), t.map(i => i.votos)); });
  }

  /* estatística */
  function estat() {
    $("#cats-l").innerHTML = GR.map(g => `<div class="list-group-item bg-light small text-uppercase text-muted">${g.nome}</div>` + catsDe(g.id).map(c => `<button class="list-group-item list-group-item-action ${c.id === catSel ? "active" : ""}" data-c="${c.id}"><i class="bi ${c.ic} me-2"></i>${E(c.nome)}</button>`).join("")).join("");
    const c = CATS.find(x => x.id === catSel), t = Store.tally(c.id), tot = t.reduce((a, b) => a + b.votos, 0), outros = Store.dados().outros[c.id] || [];
    $("#detalhe").innerHTML = `
      <div class="d-flex flex-wrap justify-content-between gap-2 mb-3"><div><h3 class="mb-1">${E(T(c))}</h3>
        <div class="venc"><i class="bi bi-trophy"></i> ${c.tipo === "mun" ? "Município vencedor" : "Escola vencedora"}: <strong>${E(Store.vencedor(t))}</strong> · Província do Uíge</div></div>
        <div class="d-flex gap-2 align-items-start"><button class="btn btn-gala btn-sm" id="pdf-c"><i class="bi bi-file-earmark-pdf"></i> PDF</button><button class="btn btn-outline-gala btn-sm" id="csv-c"><i class="bi bi-filetype-csv"></i> CSV</button></div></div>
      <div class="row g-3"><div class="col-xl-6"><div class="cbox" style="height:${Math.max(240, t.length * 24 + 40)}px"><canvas id="ch-est"></canvas></div></div>
      <div class="col-xl-6"><div class="table-responsive"><table class="table table-sm align-middle"><thead><tr><th>#</th><th>${c.tipo === "mun" ? "Município" : "Escola"}</th><th class="text-end">Público</th><th class="text-end">Import.</th><th class="text-end">Total</th><th>Nível</th><th class="text-end">%</th></tr></thead><tbody>
      ${t.map((i, k) => `<tr class="${k === 0 && i.votos ? "table-warning" : ""}"><td>${i.rk}</td><td>${E(i.nome)}</td><td class="text-end">${i.publico}</td><td class="text-end">${i.extra}</td><td class="text-end"><strong>${i.votos}</strong></td><td><div class="prog"><div style="width:${i.pct}%"></div></div></td><td class="text-end">${fmt(i.pct)}</td></tr>`).join("")}
      </tbody><tfoot><tr><th></th><th>Total</th><th class="text-end">${t.reduce((a, b) => a + b.publico, 0)}</th><th class="text-end">${t.reduce((a, b) => a + b.extra, 0)}</th><th class="text-end">${tot}</th><th></th><th class="text-end">100%</th></tr></tfoot></table></div>
      ${outros.length ? `<div class="small text-muted">Respostas fora da lista (não contadas): ${outros.map(o => E(o.label) + " (" + o.votes + ")").join("; ")}</div>` : ""}</div></div>`;
    draw("ch-est", "horizontal", t.map(i => short(i.nome)), t.map(i => i.votos));
    $("#pdf-c").onclick = () => Report.pdf([c.id]); $("#csv-c").onclick = () => Report.csv([c.id]);
  }
  $("#cats-l").onclick = e => { const b = e.target.closest("[data-c]"); if (b) { catSel = b.dataset.c; if (charts["ch-est"]) { charts["ch-est"].destroy(); delete charts["ch-est"]; } sigs["ch-est"] = null; estat(); } };
  $("#pdf-all").onclick = () => Report.pdf(CATS.map(c => c.id)); $("#csv-all").onclick = () => Report.csv(CATS.map(c => c.id));

  /* resultados finais */
  const quando = t => new Date(t).toLocaleString("pt-PT");
  async function pedirChave() { if (!Store.remote || Store.chave()) return true; const k = await Dlg.prompt("Chave de publicação (CHAVE_ADMIN definida no Apps Script):", "Chave de publicação"); if (!k || !k.trim()) return false; Store.chave(k.trim()); return true; }
  /* apuramento com soma automática dos votos importados ao total do público */
  function apurarComSoma() {
    const snap = Store.apurar(), ex = Store.totalExtra();
    if (Store.remote && ex > 0) { snap.votos += ex; snap.participantes = snap.votos; snap.extra = 0; localStorage.setItem("gala_uige_apur_v4", JSON.stringify(snap)); }
    return snap;
  }
  function anunciar() {
    const d = Store.dados(), ex = Store.totalExtra();
    if (!d.total && !ex) return alert("Ainda não existem votos para apurar.");
    apurarComSoma();
    view === "gala" ? gala() : result();
  }
  function quadro() {
    const s = Store.apuramento();
    if (!s) return '<div class="alert alert-secondary small mb-0">Ainda não foram anunciados os vencedores. Clique em <strong>Anunciar vencedores</strong>.</div>';
    const cel = i => `<strong>${E(i.nome)}</strong><div class="small text-muted">${fmt(i.pct)} · ${i.votos} votos</div>`;
    const linha = c => { const t = s.cats[c.id].top, g = r => t.filter(i => i.rk === r).map(cel).join("<hr class='my-1'>") || "—"; return `<tr><td>${E(c.nome)}${s.cats[c.id].empate ? ' <span class="badge text-bg-warning">empate</span>' : ""}</td><td>${g(1)}</td><td>${g(2)}</td><td>${g(3)}</td></tr>`; };
    return `<div class="painel"><div class="d-flex flex-wrap justify-content-between align-items-center mb-2"><h3 class="mb-0">Quadro de vencedores</h3><span class="small text-muted">Apurado em ${quando(s.ts)} · ${s.votos} respostas${s.extra ? " + " + s.extra + " votos importados" : ""}</span></div>
      <div class="table-responsive"><table class="table align-middle mb-0"><thead><tr><th>Votação</th><th>1.º lugar</th><th>2.º lugar</th><th>3.º lugar</th></tr></thead><tbody>${GR.map(g => `<tr class="table-light"><td colspan="4"><strong>${g.nome}</strong> <span class="small text-muted">${E(g.desc)}</span></td></tr>` + catsDe(g.id).map(linha).join("")).join("")}</tbody></table></div></div>`;
  }
  function result() {
    const pub = Store.publicados(), snap = Store.apuramento();
    $("#quadro").innerHTML = quadro();
    $("#res-g").innerHTML = GR.map(g => `<div class="col-12"><h3 class="serif mt-2 mb-0" style="color:var(--verde)">${g.nome}</h3><div class="small text-muted">${E(g.desc)}</div></div>` + catsDe(g.id).map(c => { const top = snap ? snap.cats[c.id].top : Store.top3(c.id), p = pub[c.id];
      return `<div class="col-xl-4 col-md-6"><div class="painel"><div class="d-flex justify-content-between align-items-start mb-2"><h3 class="mb-0" style="font-size:.95rem"><i class="bi ${c.ic} me-1" style="color:var(--ouro)"></i>${E(c.nome)}</h3>
        <span>${snap && snap.cats[c.id].empate ? `<span class="badge text-bg-warning me-1">${snap.cats[c.id].manual ? "Empate resolvido" : "Empate"}</span>` : ""}${p ? `<span class="badge text-bg-success">No site</span>` : `<span class="badge text-bg-secondary">Não publicado</span>`}</span></div>
        <div class="small text-muted mb-2">${snap ? "Apurado em " + quando(snap.ts) : "Pré-visualização"}${p ? " · publicado em " + quando(p.ts) : ""}</div>
        ${top.map(i => `<div class="res-row"><span><strong>${i.rk}.º</strong> &nbsp;${E(i.nome)}</span><strong>${fmt(i.pct)} · ${i.votos}</strong></div>`).join("") || '<div class="text-muted small mb-2">Ainda sem votos.</div>'}
        <div class="d-flex flex-wrap gap-2 mt-3">${snap && snap.cats[c.id].empate ? `<button class="btn btn-ouro btn-sm" data-emp="${c.id}"><i class="bi bi-pencil-square"></i> ${snap.cats[c.id].manual ? "Editar desempate" : "Resolver empate"}</button>` : ""}<button class="btn btn-gala btn-sm" data-pub="${c.id}" ${top.length ? "" : "disabled"}><i class="bi bi-megaphone"></i> ${p ? "Republicar" : "Publicar"}</button>${p ? `<button class="btn btn-outline-danger btn-sm" data-un="${c.id}">Retirar</button>` : ""}</div></div></div>`; }).join("")).join("");
  }
  async function enviar(btn) {
    if (!(await pedirChave())) return false;
    if (btn) btn.disabled = true; const r = await Store.enviarPub(); if (btn) btn.disabled = false;
    alert(r.ok ? "Resultados actualizados no site." : r.msg); result(); return r.ok;
  }
  $("#res-g").onclick = async e => { const p = e.target.closest("[data-pub]"), u = e.target.closest("[data-un]"), m = e.target.closest("[data-emp]"); if (m) return abrirEmpate(m.dataset.emp);
    if (p && await Dlg.confirm("Publicar este resultado na página inicial?", "Publicar resultado")) { Store.publicar(p.dataset.pub); await enviar(p); }
    if (u && await Dlg.confirm("Retirar este resultado da página inicial?", "Retirar resultado")) { Store.retirar(u.dataset.un); await enviar(u); } };
  $("#anunciar").onclick = anunciar; $("#anunciar2").onclick = anunciar;
  $("#pub-all").onclick = async e => { if (!Store.apuramento()) return alert("Primeiro clique em Anunciar vencedores."); if (await Dlg.confirm("Publicar na página inicial os resultados de todas as votações?", "Publicar tudo")) { CATS.forEach(c => Store.publicar(c.id)); await enviar(e.currentTarget); } };
  $("#un-all").onclick = async e => { if (await Dlg.confirm("Retirar todos os resultados publicados?", "Retirar tudo")) { CATS.forEach(c => Store.retirar(c.id)); await enviar(e.currentTarget); } };

  /* desempate manual: uma entidade por lugar, sem repetições */
  let empId = null;
  function abrirEmpate(id) {
    empId = id; const c = CATS.find(x => x.id === id), auto = Store.top3(id), cur = Store.apuramento().cats[id].top.slice().sort((a, b) => a.rk - b.rk).map(x => x.nome), n = Math.min(3, auto.length);
    $("#mEmpT").textContent = "Resolver empate · " + T(c);
    $("#mEmpP").textContent = "Há votos iguais nesta votação. Escolha " + (c.tipo === "mun" ? "o município" : "a escola") + " que fica em cada lugar. Cada lugar tem uma só entidade. Se já publicou, volte a publicar depois de guardar.";
    $("#mEmpS").innerHTML = Array.from({ length: n }, (_, i) => `<label class="form-label small mt-2 mb-1">${i + 1}.º lugar</label><select class="form-select" data-pos="${i}">${auto.map(a => `<option value="${E(a.nome)}" ${a.nome === cur[i] ? "selected" : ""}>${E(a.nome)} (${a.votos} votos)</option>`).join("")}</select>`).join("");
    $("#mEmpE").classList.add("d-none"); bootstrap.Modal.getOrCreateInstance($("#mEmp")).show();
  }
  $("#mEmpOk").onclick = () => { const nomes = $$("#mEmpS select").map(s => s.value);
    if (new Set(nomes).size !== nomes.length) { $("#mEmpE").textContent = "A mesma entidade não pode ocupar dois lugares."; return $("#mEmpE").classList.remove("d-none"); }
    Store.definirOrdem(empId, nomes); Store.apurar(); bootstrap.Modal.getInstance($("#mEmp")).hide(); result(); };
  $("#mEmpR").onclick = () => { Store.limparManual(empId); Store.apurar(); bootstrap.Modal.getInstance($("#mEmp")).hide(); result(); };

  /* votos importados */
  let impLinhas = [];
  function extraInit() {
    if ($("#x-cat").options.length) return;
    $("#x-cat").innerHTML = CATS.map(c => `<option value="${c.id}">${E(T(c))}</option>`).join(""); xLab();
  }
  function xLab() { const c = $("#x-cat").value; $("#x-lab").innerHTML = Store.tally(c).map(i => `<option value="${E(i.nome)}">${E(i.nome)}</option>`).join(""); }
  $("#x-cat").onchange = xLab;
  function extra() {
    const ex = Store.dados().extras, tot = Store.totalExtra();
    const grupos = {};
    ex.forEach(e => { const k = e.contest + "|" + e.label; const g = grupos[k] = grupos[k] || { contest: e.contest, label: e.label, votes: 0, n: 0, ids: [], ts: 0, origem: e.origem || "", nota: e.nota || "" };
      g.votes += e.votes || 0; g.n++; g.ids.push(e.id); if (e.ts > g.ts) { g.ts = e.ts; g.origem = e.origem || g.origem; g.nota = e.nota || g.nota; } });
    const linhas = Object.values(grupos).sort((a, b) => b.ts - a.ts);
    $("#x-tot").textContent = ex.length ? `${linhas.length} entidade(s) · ${ex.length} registo(s) · ${tot} votos importados · ${Store.dados().total} respostas do público.` : "Ainda não há votos importados.";
    $("#x-lista").innerHTML = linhas.map(g => { const c = CATS.find(x => x.id === g.contest);
      return `<tr><td class="small">${quando(g.ts)}</td><td class="small">${E(c ? T(c) : g.contest)}</td><td>${E(g.label)}${g.n > 1 ? ` <span class="badge text-bg-secondary">${g.n} registos</span>` : ""}</td><td class="text-end"><strong>${g.votes}</strong></td><td class="small">${E(g.origem)}${g.nota ? '<div class="text-muted">' + E(g.nota) + "</div>" : ""}</td><td class="text-end"><button class="btn btn-sm text-primary me-1" data-xedit="${E(g.ids.join(","))}" title="Editar votos (+/-)"><i class="bi bi-pencil-square"></i></button><button class="btn btn-sm text-danger" data-xdel="${E(g.ids.join(","))}" title="Anular"><i class="bi bi-x-circle"></i></button></td></tr>`; }).join("") || '<tr><td colspan="6" class="text-muted">Sem registos.</td></tr>';
  }
  async function gravar(itens) {
    if (!(await pedirChave())) return;
    const r = await Store.extraAdd(itens); await Store.load(); extra(); alert(r.ok ? itens.length + " registo(s) gravado(s)." : r.msg); return r.ok;
  }
  $("#x-add").onclick = async () => { const c = CATS.find(x => x.id === $("#x-cat").value), n = parseInt($("#x-n").value, 10), lab = $("#x-lab").value;
    if (!(n > 0 && n <= 100000)) return alert("Indique um número de votos válido.");
    if (!$("#x-or").value.trim()) return alert("Indique a origem dos votos (por exemplo: votos presenciais).");
    if (!(await Dlg.confirm(`Registar ${n} voto(s) para "${lab}" em "${T(c)}"?\nFicam registados como votos importados, separados dos do público.`, "Confirmar registo"))) return;
    if (await gravar([{ contest: c.id, label: lab, votes: n, origem: $("#x-or").value.trim(), nota: $("#x-nt").value.trim() }])) { $("#x-n").value = ""; $("#x-nt").value = ""; } };
  $("#x-lista").onclick = async e => {
    const ed = e.target.closest("[data-xedit]"), b = e.target.closest("[data-xdel]");
    if (!ed && !b) return;
    const ids = (ed ? ed.dataset.xedit : b.dataset.xdel).split(",");
    const rec = Store.dados().extras.find(x => x.id === ids[0]); if (!rec) return;
    const grupo = Store.dados().extras.filter(x => x.contest === rec.contest && x.label === rec.label);
    const atual = grupo.reduce((a, x) => a + (x.votes || 0), 0);
    const c = CATS.find(x => x.id === rec.contest);
    if (ed) {
      const val = await Dlg.prompt(`Editar votos de "${rec.label}" em "${T(c)}"\nTotal atual da entidade: ${atual} votos (${grupo.length} registo(s))\nNovo total (número), ou +N para somar / -N para subtrair:`, "Editar votos importados", { type: "text" });
      if (val === null) return;
      const t = val.trim(), m = /^([+-]?)(\d+)$/.exec(t); if (!m) return alert("Indique um número válido, ou +N / -N.");
      const nv = m[1] === "+" ? atual + (+m[2]) : m[1] === "-" ? atual - (+m[2]) : +m[2];
      if (!(nv > 0 && nv <= 1000000)) return alert("O novo valor tem de ser entre 1 e 1 000 000.");
      if (nv === atual) return;
      if (!(await Dlg.confirm(`Alterar "${rec.label}" (${T(c)}) de ${atual} para ${nv} votos?`, "Confirmar edição"))) return;
      if (!(await pedirChave())) return;
      let r2 = { ok: true };
      for (const id of ids) { const r = await Store.extraDel(id); if (!r.ok) { r2 = r; break; } }
      if (r2.ok) r2 = await Store.extraAdd([{ contest: rec.contest, label: rec.label, votes: nv, origem: rec.origem || "", nota: rec.nota || "" }]);
      await Store.load(); extra(); if (!r2.ok) alert(r2.msg); return;
    }
    if (!(await Dlg.confirm(`Anular ${grupo.length > 1 ? grupo.length + " registos de " : ""}"${rec.label}" (${atual} votos)?`, "Anular registo"))) return;
    if (!(await pedirChave())) return;
    let r = { ok: true };
    for (const id of ids) { const rr = await Store.extraDel(id); if (!rr.ok) { r = rr; break; } }
    await Store.load(); extra(); if (!r.ok) alert(r.msg);
  };
  const KU = "gala_uige_extra_undo_v1";
  $("#x-dup").onclick = async () => {
    const ex = Store.dados().extras;
    if (!ex.length) return alert("Ainda não há votos importados para duplicar.");
    const tot = ex.reduce((a, x) => a + (x.votes || 0), 0);
    if (!(await Dlg.confirm(`Duplicar todos os votos importados?\n${ex.length} registo(s) · ${tot} votos → passarão a ${tot * 2} votos.\nO sistema reflete isto em todo o lado: totais, categorias e gala.`, "Duplicar dados"))) return;
    if (!(await pedirChave())) return;
    localStorage.setItem(KU, JSON.stringify(ex.map(x => ({ contest: x.contest, label: x.label, votes: x.votes, origem: x.origem || "", nota: x.nota || "" }))));
    const itens = ex.map(x => ({ contest: x.contest, label: x.label, votes: x.votes, origem: (x.origem || "") + " (duplicado)", nota: x.nota || "" }));
    const r = await Store.extraAdd(itens); await Store.load(); extra();
    if (r.ok) alert(`${itens.length} registo(s) duplicado(s): +${tot} votos importados (total ${tot * 2}). Já refletido em todo o sistema.\nPode desfazer com "Restaurar estado inicial".`); else alert(r.msg);
  };
  $("#x-undo").onclick = async () => {
    let bak = null; try { bak = JSON.parse(localStorage.getItem(KU) || "null"); } catch (e) {}
    if (!bak || !bak.length) return alert("Ainda não há estado anterior guardado (o estado inicial é guardado automaticamente ao duplicar dados).");
    const tot = bak.reduce((a, x) => a + (x.votes || 0), 0), atual = Store.totalExtra();
    if (!(await Dlg.confirm(`Restaurar o estado inicial (antes da duplicação)?\nVotos importados: ${atual} → ${tot}.`, "Restaurar estado inicial"))) return;
    if (!(await pedirChave())) return;
    let r = { ok: true };
    for (const e of Store.dados().extras.slice()) { const rr = await Store.extraDel(e.id); if (!rr.ok) { r = rr; break; } }
    if (r.ok) r = await Store.extraAdd(bak);
    await Store.load(); extra(); localStorage.removeItem(KU);
    if (r.ok) alert(`Estado inicial restaurado: ${tot} votos importados.`); else alert(r.msg);
  };
  const norm = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/n[º°]/g, "").replace(/[^a-z0-9]/g, "");
  $("#x-modelo").onclick = () => { const L = ["categoria_id;categoria;entidade;votos;origem;nota"]; CATS.forEach(c => Store.tally(c.id).forEach(i => L.push([c.id, T(c), i.nome, 0, "", ""].join(";"))));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + L.join("\r\n")], { type: "text/csv;charset=utf-8" })); a.download = "modelo-votos-importados.csv"; a.click(); };
  $("#x-file").onchange = async e => { const f = e.target.files[0]; if (!f) return; const txt = (await f.text()).replace(/^\ufeff/, ""), linhas = txt.split(/\r?\n/).filter(l => l.trim()), out = [], erros = [];
    const sep = (linhas[0] || "").includes(";") ? ";" : ",";
    linhas.forEach((l, i) => { const p = l.split(sep).map(x => x.replace(/^"|"$/g, "").trim()); if (i === 0 && /categoria/i.test(p[0])) return;
      const v = parseInt(p[3] != null && p.length >= 5 ? p[3] : p[2], 10), c = CATS.find(x => x.id === p[0]); if (!(v > 0)) return;
      const ent = p.length >= 5 ? p[2] : p[1]; if (!c) return erros.push("linha " + (i + 1) + ": categoria_id desconhecido (" + p[0] + ")");
      const m = Store.tally(c.id).find(x => norm(x.nome) === norm(ent)); if (!m) return erros.push("linha " + (i + 1) + ": entidade não existe em " + c.id + " (" + ent + ")");
      out.push({ contest: c.id, label: m.nome, votes: v, origem: (p.length >= 5 ? p[4] : p[3]) || "Importação CSV", nota: (p.length >= 6 ? p[5] : p[4]) || "" }); });
    impLinhas = erros.length ? [] : out; $("#x-imp").disabled = !impLinhas.length;
    $("#x-prev").innerHTML = erros.length ? `<span class="text-danger">${erros.slice(0, 6).map(E).join("<br>")}</span>` : `${out.length} linha(s) válida(s), ${out.reduce((a, b) => a + b.votes, 0)} votos no total.`; };
  $("#x-imp").onclick = async () => { if (!impLinhas.length || !(await Dlg.confirm(`Importar ${impLinhas.length} linha(s) (${impLinhas.reduce((a, b) => a + b.votes, 0)} votos)?`, "Importar CSV"))) return; if (await gravar(impLinhas)) { impLinhas = []; $("#x-imp").disabled = true; $("#x-prev").textContent = ""; $("#x-file").value = ""; } };

  /* apresentação, participação, definições */
  function gala() { const s = Store.apuramento();
    $("#gala-st").innerHTML = s ? `<span class="badge text-bg-success">Vencedores apurados</span> <span class="small text-muted">em ${quando(s.ts)} · ${s.votos} respostas${s.extra ? " + " + s.extra + " votos importados" : ""}</span>` : '<span class="badge text-bg-warning">Ainda não apurado</span> <span class="small text-muted">Clique em Anunciar vencedores antes de abrir a apresentação.</span>'; vidSt(); }
  $("#abrir-gala").onclick = () => { if (!Store.apuramento()) return alert("Primeiro clique em Anunciar vencedores."); window.open("gala.html", "_blank"); };

  /* vídeo de apresentação (slide de vídeo da gala) — guardado em IndexedDB (até 5 GB) */
  async function vidSt() { let v = null; try { v = await VidDB.get("video"); } catch (e) {}
    $("#vid-st").innerHTML = v && v.blob ? `<span class="badge text-bg-success">Vídeo personalizado ativo</span> ${E(v.name)} · ${(v.size / 1048576).toFixed(1)} MB` : '<span class="badge text-bg-secondary">Sem vídeo personalizado</span> — a gala usa o vídeo de exemplo <code>vid/municipios.mp4</code>.'; }
  $("#vid-file").onchange = async e => { const f = e.target.files[0]; if (!f) return;
    if (f.size > 5 * 1024 * 1024 * 1024) { e.target.value = ""; return alert("Vídeo demasiado grande (máx. 5 GB)."); }
    try { await VidDB.put("video", { name: f.name, size: f.size, type: f.type || "video/mp4", blob: f }); await vidSt(); alert(`Vídeo "${f.name}" guardado (${(f.size / 1048576).toFixed(1)} MB). Será usado no slide de vídeo da gala.`); }
    catch (err) { alert("Não foi possível guardar o vídeo (o navegador não tem espaço suficiente). Tente um ficheiro mais pequeno ou mais comprimido."); }
    e.target.value = ""; };
  $("#vid-ex").onclick = async () => { try { await VidDB.del("video"); } catch (e) {} await vidSt(); alert("A apresentação vai usar o vídeo de exemplo do projeto (vid/municipios.mp4)."); };
  $("#vid-rm").onclick = async () => { try { await VidDB.del("video"); } catch (e) {} await vidSt(); alert("Vídeo personalizado removido. A gala passa a usar o vídeo de exemplo (vid/municipios.mp4)."); };
  function part() {
    const d = Store.dados();
    $("#kp2").innerHTML = kpi([["Respostas recebidas", d.total], ["Votos importados", Store.totalExtra()], ["Dias com votos", d.dias.l.length]], "col-md-4");
    draw("ch-dia", "bar", d.dias.l, d.dias.v); draw("ch-hora", "bar", d.horas.map((_, i) => i + "h"), d.horas);
  }
  function def() {
    const d = Store.dados(), c = Store.config;
    $("#gstat").innerHTML = Store.remote ? (d.ok ? '<span class="badge text-bg-success">Ligado ao Google Sheets</span> última leitura às ' + new Date(d.ts).toLocaleTimeString("pt-PT") : '<span class="badge text-bg-danger">Sem ligação</span> ' + E(d.erro || "")) : '<span class="badge text-bg-warning">Modo ensaio</span> ENDPOINT não configurado.';
    const fora = CATS.reduce((a, x) => a + (d.outros[x.id] || []).reduce((s, o) => s + o.votes, 0), 0);
    $("#gperg").innerHTML = `<div class="res-row"><span>Votações com dados</span><strong class="${Object.keys(d.cats).length === CATS.length ? "text-success" : "text-danger"}">${Object.keys(d.cats).length} de ${CATS.length}</strong></div><div class="res-row"><span>Respostas fora da lista (não contadas)</span><strong>${fora}</strong></div><div class="small text-muted mt-2">Respostas escritas em "Outro" que não correspondem a nenhuma entidade da lista não entram na contagem. Consulte-as em Estatística.</div>`;
    $("#ensaio").classList.toggle("d-none", Store.remote); $("#gchave").classList.toggle("d-none", !Store.remote);
    $("#link-form").href = c.FORM_URL;
  }
  $("#chave").onclick = async () => { const k = await Dlg.prompt("Chave de publicação (CHAVE_ADMIN definida no Apps Script):", "Chave de publicação"); if (k !== null) { Store.chave(k.trim()); alert("Chave guardada nesta sessão."); } };
  $("#seed").onclick = async () => { Store.ensaio(Math.max(1, Math.min(2000, +$("#nseed").value || 100))); await tick(); alert("Dados de ensaio gerados."); };
  $("#rmdemo").onclick = async () => { Store.limparEnsaio(); await tick(); alert("Dados de ensaio removidos."); };

  gate();
})();

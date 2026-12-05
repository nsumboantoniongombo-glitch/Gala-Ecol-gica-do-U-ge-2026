/* Dados da votação: 12 votações municipais (3 categorias x classes B, C, D, E) + 3 votações de escolas.
   Fonte: Google Sheets via Apps Script (ou modo ensaio local). Inclui votos importados pelo admin, sempre separados dos do público. */
(function (w) {
  const CLASSES = {
    B: ["Maquela do Zombo", "Negage"],
    C: ["Damba", "Cangola", "Bembe"],
    D: ["Ambuíla", "Dange-Quitexe", "Milunga", "Mucaba", "Sanza Pombo", "Púri", "Quimbele", "Songo"],
    E: ["Nova Esperança", "Bungo", "Lucunga", "Vista Alegre", "Massau", "Sacandica", "Quipedro", "Nsosso", "Alto Zaza"]
  };
  const ESC = {
    esl: ["Instituto Técnico de Saúde", "Colégio Nº 14089 UGE do Mendembo", "Escola Primária Nº 14030 UGE – Pedreira", "Colégio Nº 14087 UGE – Catapa", "Escola Primária Nº 14027 UGE – Quilamba Kiaxi", "Complexo Escolar Nº 14065 – Quilumosso"],
    esv: ["Instituto Técnico Agrário de Negage", "Complexo Escolar Tungo Lulendo do Culo", "Colégio Nº 14087 UGE – Catapa", "Escola Primária Nº 14003 UGE – Mbemba Ngango", "Complexo Escolar Nº 14075 UGE – Quica", "Liceu Nº 14092 UGE do Uíge", "Liceu Nº 14097 UGE do Quilumosso"],
    hor: ["Centro Infantil do Kilumosso Centro", "Complexo Escolar Nº 14075 UGE – Quica", "Escola Primária 14040 UGE – Culo", "Escola Primária Nº 14044 UGE – Quigima II"]
  };
  const MC = [{ k: "arb", nome: "Município mais arborizado", ic: "bi-tree" }, { k: "lim", nome: "Município mais limpo", ic: "bi-recycle" }, { k: "bio", nome: "Município que mais conserva a biodiversidade", ic: "bi-flower1" }];
  const EC = [{ k: "esl", nome: "Escola mais limpa", ic: "bi-stars" }, { k: "esv", nome: "Escola com melhor espaço verde", ic: "bi-tree-fill" }, { k: "hor", nome: "Escola com melhor horta escolar", ic: "bi-basket" }];
  const CATS = [];
  Object.keys(CLASSES).forEach(cl => MC.forEach(m => CATS.push({ id: m.k + "_" + cl, k: m.k, nome: m.nome, tipo: "mun", classe: cl, grupo: cl, ic: m.ic })));
  EC.forEach(e => CATS.push({ id: e.k, k: e.k, nome: e.nome, tipo: "esc", classe: null, grupo: "esc", ic: e.ic }));
  const GRUPOS = Object.keys(CLASSES).map(cl => ({ id: cl, nome: "Classe " + cl, desc: CLASSES[cl].join(", "), tipo: "mun" })).concat([{ id: "esc", nome: "Escolas", desc: "Resultados gerais, sem divisão por classes", tipo: "esc" }]);
  const titulo = c => c.classe ? c.nome + " · Classe " + c.classe : c.nome;

  const C = w.GALA_CONFIG || {}, REMOTE = !!C.ENDPOINT;
  const KD = "gala_uige_ensaio_v4", KX = "gala_uige_extra_ensaio_v4", KA = "gala_uige_apur_v4", KP = "gala_uige_pubensaio_v4", KM = "gala_uige_manual_v4", KS = "gala_uige_admin", KK = "gala_uige_chave";
  const ADMIN = { email: "admin@galaecologica.ao", senha: "Uige@2026" };
  const vazio = () => ({ ok: false, erro: null, total: 0, participantes: 0, duplicados: 0, dias: { l: [], v: [] }, horas: Array(24).fill(0), cats: {}, outros: {}, extras: [], pub: {}, ts: 0 });
  let D = vazio();

  const rd = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const wr = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const lista = c => c.tipo === "mun" ? CLASSES[c.classe] : ESC[c.k];
  function rank(items) { let r = 0; return items.map((it, i) => { if (i === 0 || it.votos !== items[i - 1].votos) r = i + 1; return { ...it, rk: r }; }); }

  function aplicar(r) {
    if (r && r.error) throw new Error(r.error);
    if (!r || !r.ok) throw new Error("resposta inválida");
    if (!r.contests) throw new Error("O Apps Script ainda não tem a versão nova (falta atualizar o Code.gs e publicar Nova versão).");
    const cats = {}, outros = {};
    r.contests.forEach(c => { cats[c.id] = {}; (c.options || []).forEach(o => cats[c.id][o.label] = { p: o.votes || 0, x: o.extra || 0 }); outros[c.id] = c.outros || []; });
    D = { ok: true, erro: null, total: r.total || 0, participantes: r.participantes || r.total || 0, duplicados: r.duplicados || 0, dias: r.dias || { l: [], v: [] }, horas: r.horas || Array(24).fill(0), cats, outros, extras: r.extras || [], pub: r.pub || {}, ts: Date.now() };
  }
  function jsonp(u) {
    return new Promise((res, rej) => { const cb = "gcb" + Date.now() + Math.floor(Math.random() * 1e4), s = document.createElement("script");
      const fim = () => { delete w[cb]; s.remove(); clearTimeout(to); }, to = setTimeout(() => { fim(); rej(new Error("tempo esgotado")); }, 20000);
      w[cb] = d => { fim(); res(d); }; s.onerror = () => { fim(); rej(new Error("sem ligação")); }; s.src = u + "&callback=" + cb; document.head.appendChild(s); });
  }
  async function pedir(acao) {
    const u = C.ENDPOINT + (C.ENDPOINT.includes("?") ? "&" : "?") + "acao=" + acao + "&t=" + Date.now();
    try { const r = await fetch(u, { cache: "no-store" }); return await r.json(); } catch (e) { return await jsonp(u); }
  }
  function demoDados() {
    const d = rd(KD, null), ex = rd(KX, []), cats = {};
    CATS.forEach(c => { cats[c.id] = {}; lista(c).forEach(n => cats[c.id][n] = { p: (d && d.cats[c.id] && d.cats[c.id][n]) || 0, x: 0 }); });
    ex.forEach(e => { if (cats[e.contest] && cats[e.contest][e.label]) cats[e.contest][e.label].x += e.votes; });
    D = { ...vazio(), ok: true, total: d ? d.total : 0, participantes: d ? d.total : 0, dias: d ? d.dias : { l: [], v: [] }, horas: d ? d.horas : Array(24).fill(0), cats, extras: ex, pub: rd(KP, {}), ts: Date.now() };
  }

  const Store = {
    CATS, CLASSES, GRUPOS, MC, EC, esc, titulo, remote: REMOTE, config: C,
    dados() { return D; },
    async load() {
      try { if (REMOTE) aplicar(await pedir("dados")); else demoDados(); } catch (e) { D.ok = false; D.erro = e.message; }
      return D;
    },
    async loadPub() {
      try { if (REMOTE) { const r = await pedir("pub"); if (r && r.ok) D.pub = r.pub || {}; } else D.pub = rd(KP, {}); } catch (e) {}
      return D.pub;
    },
    tally(catId) {
      const cat = CATS.find(c => c.id === catId), m = {};
      if (!REMOTE) lista(cat).forEach(n => m[n] = { p: 0, x: 0 });
      Object.entries(D.cats[catId] || {}).forEach(([n, v]) => m[n] = v);
      const arr = Object.keys(m).map(n => ({ nome: n, publico: m[n].p, extra: m[n].x, votos: m[n].p + m[n].x }));
      const total = arr.reduce((a, b) => a + b.votos, 0);
      return rank(arr.map(i => ({ ...i, pct: total ? i.votos * 100 / total : 0 })).sort((a, b) => b.votos - a.votos || a.nome.localeCompare(b.nome, "pt")));
    },
    top3(catId) { return Store.tally(catId).filter(i => i.votos > 0 && i.rk <= 3); },
    temEmpate(top) { return top.some(x => top.filter(y => y.rk === x.rk).length > 1); },
    definirOrdem(id, nomes) { const m = rd(KM, {}); m[id] = nomes; wr(KM, m); },
    limparManual(id) { const m = rd(KM, {}); delete m[id]; wr(KM, m); },
    vencedor(items) {
      if (!items.length || !items[0].votos) return "Sem votos";
      const top = items.filter(i => i.votos === items[0].votos);
      return top.length > 1 ? "Empate: " + top.map(t => t.nome).join(" / ") : items[0].nome;
    },
    totalExtra() { return D.extras.reduce((a, b) => a + (b.votes || 0), 0); },
    /* apuramento ("Anunciar vencedores") */
    apuramento() { return rd(KA, null); },
    apurar() {
      const cats = {}, man = rd(KM, {});
      CATS.forEach(c => {
        let all = Store.tally(c.id).map(i => ({ nome: i.nome, votos: i.votos, publico: i.publico, extra: i.extra, pct: i.pct, rk: i.rk }));
        const auto = all.filter(i => i.votos > 0 && i.rk <= 3), nomes = auto.map(i => i.nome), empate = Store.temEmpate(auto), ov = man[c.id];
        let top = auto, manual = false;
        if (ov && ov.length === Math.min(3, nomes.length) && new Set(ov).size === ov.length && ov.every(n => nomes.includes(n))) {
          manual = true; top = ov.map((n, i) => ({ ...all.find(a => a.nome === n), rk: i + 1 }));
          all = all.map(a => { const k = ov.indexOf(a.nome); return k >= 0 ? { ...a, rk: k + 1 } : (a.rk <= 3 && a.votos > 0 ? { ...a, rk: 4 } : a); });
        }
        cats[c.id] = { total: all.reduce((a, b) => a + b.votos, 0), extra: all.reduce((a, b) => a + b.extra, 0), n: all.length, all, top, empate, manual };
      });
      const snap = { ts: Date.now(), votos: D.total, extra: Store.totalExtra(), participantes: D.participantes, cats, dias: D.dias }; wr(KA, snap); return snap;
    },
    /* resultados publicados */
    publicados() { return D.pub || {}; },
    publicar(id) { const a = Store.apuramento(), t = a ? a.cats[id].top : Store.top3(id); if (!t.length) return false; D.pub = { ...D.pub, [id]: { ts: Date.now(), top: t.map(x => ({ nome: x.nome, votos: x.votos, pct: x.pct, rk: x.rk })) } }; return true; },
    retirar(id) { const p = { ...D.pub }; delete p[id]; D.pub = p; },
    chave(v) { if (v !== undefined) sessionStorage.setItem(KK, v); return sessionStorage.getItem(KK) || ""; },
    async enviar(corpo, confirma) {
      const k = Store.chave(); if (!k) return { ok: false, msg: "Falta a chave de publicação." };
      try { await fetch(C.ENDPOINT, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ ...corpo, chave: k }) }); } catch (e) { return { ok: false, msg: "Não foi possível contactar o Google." }; }
      for (let i = 0; i < 4; i++) { await new Promise(r => setTimeout(r, 2000)); try { if (await confirma()) return { ok: true }; } catch (e) {} }
      Store.chave(""); return { ok: false, msg: "Não foi possível confirmar a gravação. Verifique a chave (CHAVE_ADMIN), os nomes das entidades e se o Apps Script foi atualizado com a Nova versão." };
    },
    async enviarPub() {
      if (!REMOTE) { wr(KP, D.pub); return { ok: true }; }
      const alvo = JSON.parse(JSON.stringify(D.pub));
      return Store.enviar({ acao: "pub", pub: alvo }, async () => { const r = await pedir("pub"), ids = Object.keys(alvo); return r && r.pub !== undefined && Object.keys(r.pub).length === ids.length && ids.every(i => r.pub[i] && r.pub[i].ts === alvo[i].ts); });
    },
    /* votos importados pelo admin (sempre registados à parte, com origem e nota) */
    async extraAdd(itens) {
      if (!REMOTE) { const ex = rd(KX, []); itens.forEach(it => ex.push({ id: "l" + Date.now() + Math.random().toString(36).slice(2, 6), ts: Date.now(), contest: it.contest, label: it.label, votes: +it.votes, origem: it.origem || "", nota: it.nota || "" })); wr(KX, ex); D.extras = ex; D.total = D.total + D.extras.reduce((a, b) => a + (b.votes || 0), 0); D.participantes = D.total; return { ok: true }; }
      const antes = D.extras.length;
      return Store.enviar({ acao: "extra_add", itens }, async () => { const r = await pedir("dados"); return r && r.extras && r.extras.length >= antes + itens.length; });
    },
    async extraDel(id) {
      if (!REMOTE) { wr(KX, rd(KX, []).filter(e => e.id !== id)); return { ok: true }; }
      return Store.enviar({ acao: "extra_del", id }, async () => { const r = await pedir("dados"); return r && r.extras && !r.extras.some(e => e.id === id); });
    },
    /* modo ensaio */
    ensaio(n) {
      const cats = {}, dias = {}, horas = Array(24).fill(0), now = Date.now();
      CATS.forEach(c => { const l = lista(c), ws = l.map(() => Math.pow(Math.random(), 2.2) + .05), sw = ws.reduce((a, b) => a + b, 0); cats[c.id] = {}; l.forEach(x => cats[c.id][x] = 0);
        for (let i = 0; i < n; i++) { let t = sw * Math.random(), k = 0; for (; k < l.length - 1; k++) { t -= ws[k]; if (t <= 0) break; } cats[c.id][l[k]]++; } });
      for (let i = 0; i < n; i++) { const d = new Date(now - Math.random() * 6 * 864e5), key = d.toLocaleDateString("pt-PT", { day: "2-digit", month: "2-digit" }); dias[key] = (dias[key] || 0) + 1; horas[d.getHours()]++; }
      const l = Object.keys(dias).sort((a, b) => a.split("/").reverse().join().localeCompare(b.split("/").reverse().join()));
      wr(KD, { total: n, dias: { l, v: l.map(k => dias[k]) }, horas, cats });
    },
    limparEnsaio() { [KD, KX, KP, KA, KM].forEach(k => localStorage.removeItem(k)); },
    login(e, s) { if (String(e).trim().toLowerCase() === ADMIN.email && s === ADMIN.senha) { sessionStorage.setItem(KS, "1"); return true; } return false; },
    logout() { sessionStorage.removeItem(KS); },
    auth() { return sessionStorage.getItem(KS) === "1"; }
  };
  w.Store = Store;
  if (typeof module !== "undefined") module.exports = Store;
})(typeof window !== "undefined" ? window : globalThis);

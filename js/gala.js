(function () {
  const $ = s => document.querySelector(s), CATS = Store.CATS, E = Store.esc;
  const fmt = n => n.toFixed(1).replace(".", ",") + "%", nf = n => n.toLocaleString("pt-PT");
  let S, slides = [], steps = [], idx = 0, sub = 0, charts = {};
  const KV = "gala_uige_video_v1";
  const vidSrc = () => { try { const v = JSON.parse(localStorage.getItem(KV) || "null"); if (v && v.data) return v.data; } catch (e) {} return "vid/municipios.mp4"; };

  /* ajuste ao ecrã */
  const fit = () => $("#stage").style.setProperty("--s", Math.min(innerWidth / 1920, innerHeight / 1080));
  addEventListener("resize", fit); fit();

  /* acesso */
  function gate() {
    const g = $("#gate");
    if (!Store.auth()) {
      g.innerHTML = `<form class="box"><h1>Apresentação da Gala</h1><p>Acesso reservado à organização.</p><input id="ge" type="email" placeholder="Email" required><input id="gp" type="password" placeholder="Palavra-passe" required><div id="gm" style="color:#b00;font-size:.85rem;display:none">Credenciais inválidas.</div><button>Entrar</button></form>`;
      g.querySelector("form").onsubmit = e => { e.preventDefault(); if (Store.login($("#ge").value, $("#gp").value)) gate(); else $("#gm").style.display = "block"; };
      return;
    }
    S = Store.apuramento();
    if (!S) {
      g.innerHTML = `<div class="box"><h1>Vencedores ainda não apurados</h1><p>Apure agora os resultados para iniciar a apresentação.</p><button id="ap">Anunciar vencedores</button></div>`;
      $("#ap").onclick = () => { if (!Store.dados().total) return alert("Ainda não existem votos."); const s = Store.apurar(), ex = Store.totalExtra(); if (Store.remote && ex > 0) { s.votos += ex; s.participantes = s.votos; s.extra = 0; localStorage.setItem("gala_uige_apur_v4", JSON.stringify(s)); } gate(); };
      return;
    }
    g.classList.add("d-none"); $("#ctl").classList.remove("d-none"); build(); show(0, false);
  }

  /* construção dos slides */
  const top = () => `<div class="top"><img src="img/logo.jpg" alt=""><span>Gabinete Provincial do Ambiente-Uíge</span><em>Votação pública</em></div>`;
  const tipoTxt = c => c.tipo === "mun" ? "municípios" : "escolas";
  const nPrim = n => ["", "O primeiro", "Os dois primeiros", "Os três primeiros"][Math.min(n, 3)];
  function build() {
    const H = [], CATS = Store.CATS, GR = Store.GRUPOS, MC = Store.MC, EC = Store.EC;
    const escs = [...new Set(EC.flatMap(e => (S.cats[e.k] ? S.cats[e.k].all : []).map(x => x.nome)))];
    const votosTotal = CATS.reduce((a, c) => a + (S.cats[c.id] ? S.cats[c.id].total : 0), 0);
    H.push({ k: "cover", h: `<section class="slide cover"><img class="logo-g anim" style="--d:.1s" src="img/logo.jpg" alt=""><h1 class="anim" style="--d:.4s">II Gala Ecológica<br>da Província do Uíge</h1><div class="rule anim" style="--d:.7s"></div><p class="anim" style="--d:.9s">Apuramento dos resultados da votação pública</p><p class="lema anim" style="--d:1.2s">Por um Uíge mais verde, limpo e sustentável!</p></section>` });
    H.push({ k: "stats", h: `<section class="slide">${top()}<div class="kicker anim">A voz da população</div><h2 class="anim" style="--d:.1s">Participação na votação</h2>
      <div class="kpis anim" style="--d:.3s">
        <div class="kp"><b data-n="${S.participantes}">0</b><span>respostas do público</span></div>
        <div class="kp"><b data-n="16">16</b><span>escolas</span></div>
        <div class="kp"><b data-n="${CATS.length}">0</b><span>votações em disputa</span></div>
        <div class="kp"><b data-n="22">22</b><span>municípios</span></div>
      </div>
      <div class="hero anim" style="--d:.55s">
        <div class="hero-n"><b data-n="${votosTotal}">0</b><span>votos no total · ${nf(S.participantes)} respostas do público</span></div>
        <div class="hero-f">Votação de <strong>${S.dias.l[0] || "—"}</strong> a <strong>${S.dias.l[S.dias.l.length - 1] || "—"}</strong><br>${CATS.length} votações · apurado em ${new Date(S.ts).toLocaleDateString("pt-PT", { day: "numeric", month: "long", year: "numeric" })}</div>
      </div></section>`,
      on: () => { count(); } });
    H.push({ k: "disputa", h: `<section class="slide">${top()}<div class="kicker anim">O que está em disputa</div><h2 class="anim" style="--d:.1s"><b data-n="22">0</b> municípios · <b data-n="16">16</b> escolas · <b data-n="${CATS.length}">0</b> votações</h2>
      <div class="duo anim" style="--d:.3s">
        <div class="card duo-c"><h4><i class="bi bi-geo-alt"></i>Municípios por classe</h4>
          ${Object.entries(Store.CLASSES).map(([cl, ms]) => `<div class="cl-b"><span class="cl-t">Classe ${cl} · ${ms.length} municípios</span><div class="chips">${ms.map(m => `<span class="chip">${E(m)}</span>`).join("")}</div></div>`).join("")}
          <div class="duo-f">Categorias: ${MC.map(m => `${E(m.nome)} (22)`).join(" · ")} — cada uma votada nas 4 classes</div></div>
        <div class="card duo-c"><h4><i class="bi bi-mortarboard"></i>Escolas por categoria (${escs.length} no total)</h4>
          ${EC.map(e => { const n = S.cats[e.k] ? S.cats[e.k].all.length : 0; return `<div class="cl-b"><span class="cl-t"><i class="bi ${e.ic}"></i>${E(e.nome)} · ${n} escolas</span><div class="chips">${(S.cats[e.k] ? S.cats[e.k].all : []).map(x => `<span class="chip">${E(x.nome)}</span>`).join("")}</div></div>`; }).join("")}
          <div class="duo-f">Votação geral das escolas, sem divisão por classes</div></div>
      </div></section>`,
      on: () => { count(); } });
    H.push({ k: "video", h: `<section class="slide cover vs">${top()}<div class="kicker anim">Conheça o território</div><h1 class="anim" style="--d:.2s">Municípios e escolas<br>da Província do Uíge</h1><div class="rule anim" style="--d:.45s"></div>
      <div class="vwrap anim" style="--d:.6s"><video id="gala-video" src="${vidSrc()}" controls playsinline preload="metadata" autoplay="false"></video><button class="vplay" id="vplay" type="button"><i class="bi bi-play-fill"></i><span>Reproduzir</span></button></div></section>`,
      on: () => { const v = $("#gala-video"), b = $("#vplay"); if (!v || !b) return; v.currentTime = 0; v.onplay = () => b.classList.add("d-none"); v.onpause = () => b.classList.remove("d-none"); b.onclick = () => v.play(); } });
    GR.forEach(g => {
      const cs = CATS.filter(c => c.grupo === g.id), nomes = [...new Set(cs.flatMap(c => S.cats[c.id].all.map(x => x.nome)))];
      H.push({ k: "intro", h: `<section class="slide cover">${top()}<div class="kicker anim">${g.id === "esc" ? "Votação geral" : "Votação por classe"}</div><h1 class="anim" style="--d:.2s">${g.nome}</h1><div class="rule anim" style="--d:.45s"></div>
        <p class="anim" style="--d:.6s;max-width:1400px;line-height:1.5">${g.desc}</p>
        <p class="anim cats-big" style="--d:.8s">${cs.map(c => E(c.nome)).join("<br>")}</p>
        <p class="lema anim" style="--d:1.1s;font-size:28px">${nomes.length} ${g.tipo === "mun" ? "municípios" : "escolas"} · ${cs.length} categorias</p></section>` });
      cs.forEach((c, i) => {
        const d = S.cats[c.id], minTop = d.top.length ? Math.min(...d.top.map(x => x.votos)) : Infinity, oculto = x => x.votos > 0 && x.votos >= minTop;
        H.push({ k: "cs", h: `<section class="slide">${top()}<div class="kicker anim">${g.nome} · Categoria ${i + 1} de ${cs.length} · Estatística</div><h2 class="anim" style="--d:.1s">${E(c.nome)}</h2>
          <div class="split"><div class="tiles anim" style="--d:.35s">
            <div class="card tl"><small>Votos nesta votação</small><b data-n="${d.total}">0</b></div>
            <div class="card tl"><small>${tipoTxt(c)} em votação</small><b data-n="${d.n}">0</b></div>
            <div class="card tl ouro"><small>${d.top.length ? nPrim(d.top.length) : "Votação"}</small><b class="nm"><i class="bi bi-lock-fill"></i> Em segredo</b><small style="color:#e3c46f">Revelado no slide seguinte</small></div></div>
          <div class="card anim" style="--d:.55s"><h4>${d.n > 10 ? "Os 10 " + tipoTxt(c) + " mais votados" : "Votos por " + (c.tipo === "mun" ? "município" : "escola")} <span style="color:#bfd2c4;letter-spacing:1px;text-transform:none;font-weight:400">· ${d.top.length > 1 ? "os primeiros lugares ficam em segredo" : "o primeiro lugar fica em segredo"}</span></h4><div class="chbox"><canvas id="c-${c.id}"></canvas></div></div></div></section>`,
          on: () => { const t = d.all.slice(0, 10), o = opt(true); o.plugins.tooltip = { enabled: false }; chart("c-" + c.id, { type: "bar", plugins: [valLabels], data: { labels: t.map(x => oculto(x) ? "▓▓▓▓▓▓▓▓▓▓" : x.nome), datasets: [{ data: t.map(x => x.votos), backgroundColor: t.map(x => oculto(x) ? "#c19a3f" : "#2f8f57"), borderRadius: 3 }] }, options: o }); count(); } });
        const ranks = [...new Set(d.top.map(x => x.rk))].sort((a, b) => b - a), ord = [2, 1, 3].flatMap(r => d.top.filter(x => x.rk === r));
        H.push({ k: "pod", ranks, h: `<section class="slide">${top()}<div class="kicker anim">${g.nome} · Categoria ${i + 1} de ${cs.length} · Classificação final</div><h2 class="anim" style="--d:.1s">${E(c.nome)}</h2>
          ${d.top.length ? `<div class="podio">${ord.map(x => `<div class="pcol rk${x.rk}" data-rk="${x.rk}"><div class="pinfo"><i class="bi bi-trophy-fill" ${x.rk > 1 ? 'style="display:none"' : ""}></i><div class="pnm">${E(x.nome)}</div><div class="ppc">${fmt(x.pct)} <small>· ${x.votos} votos</small></div></div><div class="pbl"><b>${x.rk}</b><span>${x.rk}.º lugar</span></div></div>`).join("")}</div>` : '<div class="vazio">Sem votos nesta categoria.</div>'}</section>` });
      });
      H.push({ k: "board", h: `<section class="slide">${top()}<div class="kicker anim">Quadro de honra</div><h2 class="anim" style="--d:.1s">${g.nome}: os vencedores</h2><div class="board anim" style="--d:.4s">${cs.map(c => { const t = S.cats[c.id].top, w = t.filter(x => x.rk === 1), o = r => t.filter(x => x.rk === r).map(x => E(x.nome)).join(", ") || "—";
        return `<div class="bc"><small>${c.nome}</small><div class="w">${w.map(x => E(x.nome)).join(" / ") || "—"}</div><div class="p">${w[0] ? fmt(w[0].pct) + " dos votos" : ""}</div><div class="o">2.º ${o(2)}<br>3.º ${o(3)}</div></div>`; }).join("")}</div></section>` });
    });
    H.push({ k: "fim", h: `<section class="slide cover"><img class="logo-g anim" style="--d:.1s" src="img/logo.jpg" alt=""><h1 class="anim" style="--d:.4s">Obrigado</h1><div class="rule anim" style="--d:.7s"></div><p class="anim" style="--d:.9s">A todos os que participaram na votação e que cuidam do ambiente do Uíge.</p><p class="lema anim" style="--d:1.2s">Por um Uíge mais verde, limpo e sustentável!</p></section>` });
    $("#slides").innerHTML = H.map(x => x.h).join(""); slides = H;
  }

  /* gráficos */
  const valLabels = { id: "vl", afterDatasetsDraw(c) { const x = c.ctx; x.save(); x.fillStyle = "#fff"; x.font = "600 20px Segoe UI"; x.textBaseline = "middle"; c.getDatasetMeta(0).data.forEach((b, i) => x.fillText(c.data.datasets[0].data[i], b.x + 10, b.y)); x.restore(); } };
  function opt(h) { const tk = { color: "#cfe0d3", font: { size: 19 } }; return { indexAxis: h ? "y" : "x", responsive: true, maintainAspectRatio: false, animation: { duration: 1400 }, layout: { padding: { right: h ? 50 : 0 } }, plugins: { legend: { display: false } },
    scales: { x: { ticks: tk, grid: { color: "rgba(255,255,255,.08)" }, beginAtZero: true }, y: { ticks: { ...tk, precision: 0 }, grid: { color: "rgba(255,255,255,.08)" }, beginAtZero: true } } }; }
  function chart(id, cfg) { if (charts[id]) charts[id].destroy(); const el = document.getElementById(id); if (el) charts[id] = new Chart(el, cfg); }
  function count() { document.querySelectorAll(".slide.on [data-n]").forEach(el => { const t = +el.dataset.n, t0 = performance.now(); (function f(now) { const p = Math.min(1, (now - t0) / 1600); el.textContent = nf(Math.round(t * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(f); })(t0); }); }

  /* navegação */
  const maxSub = i => slides[i].k === "pod" ? slides[i].ranks.length : 0;
  function apply() {
    const sec = document.querySelectorAll(".slide")[idx], rk = slides[idx].ranks || [];
    sec.querySelectorAll(".pcol").forEach(c => c.classList.toggle("rev", rk.indexOf(+c.dataset.rk) < sub && rk.indexOf(+c.dataset.rk) >= 0));
    $("#cnt").textContent = (idx + 1) + " / " + slides.length;
  }
  function show(i, back) {
    document.querySelectorAll(".slide video").forEach(v => v.pause());
    document.querySelectorAll(".slide").forEach((s, k) => { s.classList.remove("on"); if (k === i) { void s.offsetWidth; s.classList.add("on"); } });
    idx = i; sub = back ? maxSub(i) : 0; apply(); if (slides[i].on) slides[i].on();
  }
  function next() { if (sub < maxSub(idx)) { sub++; apply(); if (slides[idx].ranks[sub - 1] === 1) confetti(); } else if (idx < slides.length - 1) show(idx + 1, false); }
  function prev() { if (sub > 0) { sub--; apply(); } else if (idx > 0) show(idx - 1, true); }
  $("#bn").onclick = next; $("#bp").onclick = prev;
  const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
  $("#bf").onclick = full;
  addEventListener("keydown", e => { if ($("#gate").classList.contains("d-none") === false) return;
    if (["ArrowRight", " ", "PageDown", "Enter"].includes(e.key)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "PageUp", "Backspace"].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === "Home") show(0, false); else if (e.key === "End") show(slides.length - 1, false);
    else if (e.key.toLowerCase() === "f") full(); });
  let hid; const wake = () => { $("#ctl").classList.remove("hide"); clearTimeout(hid); hid = setTimeout(() => $("#ctl").classList.add("hide"), 3000); }; addEventListener("mousemove", wake); wake();

  /* confetes */
  function confetti() {
    const c = $("#fx"), x = c.getContext("2d"); c.width = innerWidth; c.height = innerHeight;
    const cols = ["#e3c46f", "#c19a3f", "#2f8f57", "#ffffff", "#7fd19a"], P = Array.from({ length: 220 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * .6, vx: (Math.random() - .5) * 4, vy: 2 + Math.random() * 5, s: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: cols[Math.floor(Math.random() * cols.length)] })), t0 = performance.now();
    (function f(now) { x.clearRect(0, 0, c.width, c.height); P.forEach(p => { p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); });
      if (now - t0 < 5500) requestAnimationFrame(f); else x.clearRect(0, 0, c.width, c.height); })(t0);
  }
  Store.load().then(gate);
})();

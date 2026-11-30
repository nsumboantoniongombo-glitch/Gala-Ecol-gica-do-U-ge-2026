(function () {
  let S, slides = [], steps = [], idx = 0, sub = 0, charts = {};
  
  /* construcao dos slides */
  H.push({ k: "cover", h: `<section class="slide cover"><img class="logo-g anim" style="--d:.1s" src="img/logo.jpg" alt=""><h1 class="anim" style="--d:.4s">II Gala Ecológica<br>da Província do Uíge</h1><div class="rule anim" style="--d:.7s"></div><p class="anim" style="--d:.9s">Apuramento dos resultados da votação pública</p><p class="anim" style="--d:.9s">Por um Uíge mais verde, limpo e sustentável!</p></section>` });
  H.push({ k: "stats", h: `<section class="slide">${top()}<div class="kicker anim">A voz da população</div><h2 class="anim" style="--d:.1s">Participação na votação</h2>` });
  H.push({ k: "intro", h: `<section class="slide cover">${top()}<div class="kicker anim">${g.id === "esc" ? "Votação geral" : "Votação por classe"}</div><h1 class="anim" style="--d:.2s">${g.nome}</h1><div class="rule anim" style="--d:.5s"></div><p class="anim" style="--d:.7s;max-width:1400px;line-height:1.5">${g.desc}</p><p class="lema" style="font-size:24px">${nomes.length} ${g.tipo === "mun" ? "municípios" : "escolas"}</p></section>` });
  H.push({ k: "cs", h: `<section class="slide">${top()}<div class="kicker anim">${g.nome} · Categoria ${i + 1} de ${cs.length} · Estatística</div><h2 class="anim" style="--d:.1s">${E(c.nome)}</h2>` });
  H.push({ k: "pod", ranks, h: `<section class="slide">${top()}<div class="kicker anim">${g.nome} · Categoria ${i + 1} de ${cs.length} · Classificação final</div><h2 class="anim" style="--d:.1s">${E(c.nome)}</h2>` });
  H.push({ k: "board", h: `<section class="slide">${top()}<div class="kicker anim">Quadro de honra</div><h2 class="anim" style="--d:.1s">${g.nome}: os vencedores</h2><div class="board anim" style="--d:.4s">${cs.map(c => { const t = S.cats[c.id].top, w = t.filter(x => x.rk === 1), o = r => t.filter(x => x.rk === r).map(x => E(x.nome)).join(", ") || "—";})</div></section>` });
  H.push({ k: "fim", h: `<section class="slide cover"><img class="logo-g anim" style="--d:.1s" src="img/logo.jpg" alt=""><h1 class="anim" style="--d:.4s">Obrigado</h1><div class="rule anim" style="--d:.7s"></div><p class="anim" style="--d:.9s">A todos os que participaram na votação e que cuidam do ambiente do Uíge.</p><p class="lema anim" style="--d:1.2s">Por um Uíge mais verde, limpo e sustentável!</p></section>` });
  $("#slides").innerHTML = H.map(x => x.h).join(""); slides = H;
  function count() { document.querySelectorAll(".slide.on [data-n]").forEach(el => { const t = +el.dataset.n, t0 = performance.now(); (function f(now) { const p = Math.min(1, (now - t0) / 1600); el.textContent = nf(Math.round(t * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(f); })(t0); }); }
  const maxSub = i => slides[i].k === "pod" ? slides[i].ranks.length : 0;
  const sec = document.querySelectorAll(".slide")[idx], rk = slides[idx].ranks || [];
  $("#cnt").textContent = (idx + 1) + " / " + slides.length;
  document.querySelectorAll(".slide").forEach((s, k) => { s.classList.remove("on"); if (k === i) { void s.offsetWidth; s.classList.add("on"); } });
  idx = i; sub = back ? maxSub(i) : 0; apply(); if (slides[i].on) slides[i].on(); }
  function next() { if (sub < maxSub(idx)) { sub++; apply(); if (slides[idx].ranks[sub - 1] === 1) confetti(); } else if (idx < slides.length - 1) show(idx + 1, false); }
  function prev() { if (sub > 0) { sub--; apply(); } else if (idx > 0) show(idx - 1, true); }
  function show(i, back) { sub = 0; apply(); if (i >= 0 && i < slides.length) { idx = i; sub = back ? maxSub(i) : 0; apply(); if (slides[i].on) slides[i].on(); } }
  function apply() { document.querySelectorAll(".slide").forEach((s, k) => { s.classList.remove("on"); if (k === idx) { void s.offsetWidth; s.classList.add("on"); } }); document.querySelectorAll(".slide.on [data-n]").forEach(el => { const t = +el.dataset.n, t0 = performance.now(); (function f(now) { const p = Math.min(1, (now - t0) / 1600); el.textContent = nf(Math.round(t * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(f); })(t0); }); }
  document.addEventListener("keydown", function(e) { if (e.key === "ArrowRight") next(); else if (e.key === "ArrowLeft") prev(); else if (e.key === "Home") show(0, false); else if (e.key === "End") show(slides.length - 1, false); });
})();
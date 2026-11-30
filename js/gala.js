(function () {
  let S, slides = [], steps = [], idx = 0, sub = 0, charts = {};
  
  /* construcao dos slides - APENAS 3 SLIDES */
  /* Slide 1 - CAPA DA APRESENTACAO */
  H.push({ k: "cover", h: `<section class="slide cover"><img class="logo-g anim" style="--d:.1s" src="img/logo.png" alt=""><h1 class="anim" style="--d:.4s">II Gala Ecológica da Província do Uíge</h1><div class="rule anim" style="--d:.7s"></div><p class="anim" style="--d:.9s">Por um Uíge mais verde, limpo e sustentável!</p></section>` });
  /* Slide 2 - RESULTADOS PRINCIPAIS */  
  H.push({ k: "resumo", h: `<section class="slide"><div class="slide-content"><h2 class="anim" style="--d:.3s">Resultados da Votação</h2><div class="kpis anim" style="--d:.3s"><div class="kp"><b data-n="5">5</b><span>categorias</span></div><div class="kp"><b data-n="22">22</b><span>municípios</span></div><div class="kp"><b data-n="16">16</b><span>escolas</span></div></div><div class="grid2 anim" style="--d:.6s"><div class="card"><h4>Respostas por dia</h4><div class="chbox"><canvas id="c-dia"></canvas></div></div><div class="card"><h4>Votos por categoria</h4>` + porCat.map(r => '<div class="crow"><i class="bi ' + r[1] + '></i><span>' + r[0] + '</span><b>' + nf(r[2]) + '</b></div>').join("") + '</div></section>' });
  /* Slide 3 - FECHAMENTO */  
  H.push({ k: "fim", h: `<section class="slide cover"><img class="logo-g anim" style="--d:.1s" src="img/logo.png" alt=""><h1 class="anim" style="--d:.4s">Obrigado</h1><div class="rule anim" style="--d:.7s"></div><p class="anim" style="--d:.9s">A todos os que participaram na votação e que cuidam do ambiente do Uíge.<p class="lema anim" style="--d:1.2s">Por um Uíge mais verde, limpo e sustentável!</p></section>` });

  /* inicializacao */  
  $('#slides').innerHTML = H.map(x => x.h).join(""); slides = H;
  function count() { document.querySelectorAll('.slide.on [data-n]').forEach(el => { const t = +el.dataset.n, t0 = performance.now(); (function f(now) { const p = Math.min(1, (now - t0) / 1600); el.textContent = nf(Math.round(t * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(f); })(t0); }); }
  const maxSub = i => slides[i].k === 'pod' ? slides[i].ranks.length : 0;
  const sec = document.querySelectorAll('.slide')[idx], rk = slides[idx].ranks || [];
  $('#cnt').textContent = (idx + 1) + ' / ' + slides.length;
  document.querySelectorAll('.slide').forEach((s, k) => { s.classList.remove('on'); if (k === idx) { void s.offsetWidth; s.classList.add('on'); } });
  idx = i; sub = back ? maxSub(i) : 0; apply(); if (slides[i].on) slides[i].on(); }
  function next() { if (sub < maxSub(idx)) { sub++; apply(); if (slides[idx].ranks[sub - 1] === 1) confetti(); } else if (idx < slides.length - 1) show(idx + 1, false); }
  function prev() { if (sub > 0) { sub--; apply(); } else if (idx > 0) show(idx - 1, true); }
  function show(i, back) { sub = 0; apply(); if (i >= 0 && i < slides.length) { idx = i; sub = back ? maxSub(i) : 0; apply(); if (slides[i].on) slides[i].on(); } }
  function apply() { document.querySelectorAll('.slide').forEach((s, k) => { s.classList.remove('on'); if (k === idx) { void s.offsetWidth; s.classList.add('on'); } }); document.querySelectorAll('.slide.on [data-n]').forEach(el => { const t = +el.dataset.n, t0 = performance.now(); (function f(now) { const p = Math.min(1, (now - t0) / 1600); el.textContent = nf(Math.round(t * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(f); })(t0); }); }
  document.addEventListener('keydown', function(e) { if (e.key === 'ArrowRight') next(); else if (e.key === 'ArrowLeft') prev(); else if (e.key === 'Home') show(0, false); else if (e.key === 'End') show(slides.length - 1, false); });
})();
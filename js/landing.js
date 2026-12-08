(function () {
  const E = Store.esc, $ = s => document.querySelector(s), fmt = n => n.toFixed(1).replace(".", ",") + "%";
  $("#lista-cat").innerHTML = [...Store.MC.map(c => [c, "Votação em quatro classes: B, C, D e E"]), ...Store.EC.map(c => [c, "Entre as escolas participantes"])].map(([c, t]) => `<div class="col-md-6 col-lg-4"><div class="cat-card"><i class="bi ${c.ic}"></i><div><h3 class="serif">${c.nome}</h3><span>${t}</span></div></div></div>`).join("");
  $("#lista-classes").innerHTML = Store.GRUPOS.filter(g => g.tipo === "mun").map(g => `<div class="col-md-6"><div class="cat-card"><i class="bi bi-geo-alt"></i><div><h3 class="serif">${g.nome}</h3><span>${E(g.desc)}</span></div></div></div>`).join("");
  function resultados() {
    const pub = Store.publicados(), ids = Object.keys(pub), sec = $("#resultados");
    sec.classList.toggle("d-none", !ids.length); $("#nav-res").classList.toggle("d-none", !ids.length);
    $("#res-all").innerHTML = Store.GRUPOS.map(g => { const cs = Store.CATS.filter(c => c.grupo === g.id && pub[c.id]); if (!cs.length) return "";
      return `<h3 class="grupo serif mt-4">${g.nome} <small class="text-muted" style="font-size:.8rem">${E(g.desc)}</small></h3><div class="row g-3">` + cs.map(c => `<div class="col-lg-4"><div class="res-card"><h4 class="serif"><i class="bi ${c.ic}"></i> ${c.nome}</h4>
        <ol>${pub[c.id].top.map(i => `<li class="r${i.rk}"><span class="pos">${i.rk}.º</span><span class="nm">${E(i.nome)}</span><span class="vt">${fmt(i.pct)}<small>${i.votos} votos</small></span></li>`).join("")}</ol></div></div>`).join("") + "</div>"; }).join("");
  }
    resultados(); const atualizar = async () => { await Store.loadPub(); resultados(); }; atualizar(); setInterval(atualizar, 60000);

  /* cronómetro fixo até ao fim da votação: 14/12/2026 às 23h59 (hora de Angola, UTC+1) */
  const FIM_VOTACAO = new Date("2026-12-14T23:59:00+01:00").getTime();
  const cronBox = $("#cronometro"), cronTxt = $("#cron-txt");
  function tickCron() {
    if (!cronBox || !cronTxt) return;
    const d = FIM_VOTACAO - Date.now();
    if (d <= 0) { cronBox.classList.add("fim"); cronBox.querySelector(".cron-ic i").className = "bi bi-lock-fill"; cronTxt.textContent = "Votação encerrada em 14/12/2026 às 23h59"; return; }
    cronBox.classList.remove("fim"); cronBox.querySelector(".cron-ic i").className = "bi bi-stopwatch-fill";
    const dias = Math.floor(d / 864e5), h = Math.floor(d % 864e5 / 36e5), m = Math.floor(d % 36e5 / 6e4), s = Math.floor(d % 6e4 / 1e3);
    cronTxt.innerHTML = `FALTAM <b>${dias} dias, ${h} horas, ${m} minutos e ${s} segundos</b> para fechar a votação`;
  }
  tickCron(); setInterval(tickCron, 1000);
})();

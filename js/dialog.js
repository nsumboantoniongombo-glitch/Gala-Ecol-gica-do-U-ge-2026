/* Caixas de diálogo profissionais: modais centradas no ecrã.
   Dlg.alert(msg, titulo) -> Promise | Dlg.confirm(msg, titulo) -> Promise<boolean> | Dlg.prompt(msg, titulo) -> Promise<string|null>
   Substitui também o alert() nativo do browser em todas as páginas que carregarem este ficheiro. */
window.Dlg = (function () {
  const CSS = `
#dlg-back{position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;background:rgba(3,17,9,.72);backdrop-filter:blur(6px)}
#dlg-back.on{display:flex;animation:dlgF .25s ease}
@keyframes dlgF{from{opacity:0}to{opacity:1}}
.dlg{width:min(580px,92vw);background:linear-gradient(165deg,#0d3a23,#06200f);border:1px solid rgba(193,154,63,.55);border-radius:14px;box-shadow:0 30px 80px rgba(0,0,0,.65);overflow:hidden;transform:translateY(16px) scale(.97);animation:dlgC .3s cubic-bezier(.2,.9,.3,1.15) forwards}
@keyframes dlgC{to{transform:none}}
.dlg-t{padding:20px 28px;font-family:Georgia,serif;font-size:25px;color:#e3c46f;border-bottom:1px solid rgba(193,154,63,.35);background:rgba(193,154,63,.08);letter-spacing:.5px}
.dlg-m{padding:28px;font-size:17px;line-height:1.65;color:#eef4ea;white-space:pre-line}
.dlg-m input{width:100%;margin-top:16px;padding:12px 14px;font-size:16px;color:#fff;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.25);border-radius:8px;outline:none}
.dlg-m input:focus{border-color:#c19a3f}
.dlg-b{display:flex;justify-content:flex-end;gap:12px;padding:18px 28px;border-top:1px solid rgba(255,255,255,.08);background:rgba(0,0,0,.25)}
.dlg-b button{min-width:130px;padding:11px 22px;font-size:15px;font-weight:600;letter-spacing:.5px;border-radius:8px;border:1px solid transparent;cursor:pointer;transition:.15s}
.dlg-ok{background:#c19a3f;color:#1c1503}.dlg-ok:hover{background:#e3c46f}
.dlg-no{background:transparent;color:#cfe0d3;border-color:rgba(255,255,255,.3)}.dlg-no:hover{border-color:#fff;color:#fff}`;
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);

  let back = null, resolver = null;
  function ensure() {
    if (back) return;
    back = document.createElement("div"); back.id = "dlg-back";
    back.innerHTML = `<div class="dlg"><div class="dlg-t"></div><div class="dlg-m"></div><div class="dlg-b"></div></div>`;
    document.body.appendChild(back);
    back.addEventListener("mousedown", e => { if (e.target === back && back.dataset.mode !== "alert") resolve(back.dataset.mode === "confirm" ? false : null); });
    document.addEventListener("keydown", e => {
      if (!back || !back.classList.contains("on")) return;
      const mode = back.dataset.mode;
      if (e.key === "Escape") resolve(mode === "confirm" ? false : mode === "prompt" ? null : undefined);
      if (e.key === "Enter") {
        if (mode === "alert") resolve(undefined);
        else if (mode === "confirm") resolve(true);
        else if (mode === "prompt") resolve(back.querySelector("input").value);
      }
    });
  }
  function hide() { if (back) back.classList.remove("on"); resolver = null; }
  function resolve(v) { const r = resolver; hide(); if (r) r(v); }
  function show(mode, title, msg, opts) {
    ensure();
    return new Promise(res => {
      resolver = res; back.dataset.mode = mode;
      back.querySelector(".dlg-t").textContent = title || (mode === "confirm" ? "Confirmação" : mode === "prompt" ? "Introduza o valor" : "Aviso");
      back.querySelector(".dlg-m").textContent = String(msg);
      const b = back.querySelector(".dlg-b"); b.innerHTML = "";
      const mk = (txt, cls, val) => { const btn = document.createElement("button"); btn.textContent = txt; btn.className = cls; btn.onclick = () => resolve(val); b.appendChild(btn); return btn; };
      if (mode === "alert") mk("OK", "dlg-ok", undefined);
      else if (mode === "confirm") { mk("Cancelar", "dlg-no", false); mk("Confirmar", "dlg-ok", true); }
      else {
        const inp = document.createElement("input"); inp.type = (opts && opts.type) || "password"; inp.autocomplete = "off";
        back.querySelector(".dlg-m").appendChild(inp);
        mk("Cancelar", "dlg-no", null);
        const ok = mk("Guardar", "dlg-ok", undefined); ok.onclick = () => resolve(inp.value);
        setTimeout(() => inp.focus(), 80);
      }
      back.classList.add("on");
    });
  }
  const Dlg = {
    alert: (msg, title) => show("alert", title, msg),
    confirm: (msg, title) => show("confirm", title, msg),
    prompt: (msg, title, opts) => show("prompt", title, msg, opts)
  };
  window.alert = msg => { Dlg.alert(String(msg)); };
  return Dlg;
})();

/* Armazenamento grande (IndexedDB) — usado para o vídeo de apresentação (até vários GB). */
window.VidDB = (function () {
  const DB = "gala_vid", ST = "kv";
  function open() { return new Promise((res, rej) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  async function put(key, val) { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(ST, "readwrite"); t.objectStore(ST).put(val, key); t.oncomplete = () => res(true); t.onerror = () => rej(t.error); }); }
  async function get(key) { const db = await open(); return new Promise((res, rej) => { const rq = db.transaction(ST).objectStore(ST).get(key); rq.onsuccess = () => res(rq.result || null); rq.onerror = () => rej(rq.error); }); }
  async function del(key) { const db = await open(); return new Promise((res, rej) => { const t = db.transaction(ST, "readwrite"); t.objectStore(ST).delete(key); t.oncomplete = () => res(true); t.onerror = () => rej(t.error); }); }
  return { put, get, del };
})();

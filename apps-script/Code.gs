/**
 * II GALA ECOLÓGICA DA PROVÍNCIA DO UÍGE - Código do Apps Script (versão com API para o site)
 *
 * Mantém o seu dashboard antigo (função getDashboardData) e acrescenta:
 *  - API JSON para o site: resultados por classe (B, C, D, E) e escolas, votos por dia/hora;
 *  - publicação dos resultados finais no site (protegida por CHAVE_ADMIN);
 *  - votos importados/presenciais pelo admin, registados num separador próprio da folha, com auditoria.
 *
 * ACTUALIZAR (o URL /exec não muda):
 *  1) Apague o código deste projecto e cole este ficheiro. 2) Altere CHAVE_ADMIN. 3) Guarde.
 *  4) Execute "autorizar". 5) Implementar > Gerir implementações > lápis > Nova versão > Implementar.
 */
const CHAVE_ADMIN = 'ALTERE-ESTA-CHAVE';
const FUSO = 'Africa/Luanda';

const SPREADSHEET_ID = "1ZiigDxthsS3AyscyUxBKNMMjJYOKp5nDpBs3NPVFzXE";

const CLASSES = {
  B: "Maquela do Zombo e Negage",
  C: "Damba, Cangola e Bembe",
  D: "Ambuíla, Dange-Quitexe, Milunga, Mucaba, Sanza Pombo, Púri, Quimbele e Songo",
  E: "Nova Esperança, Bungo, Lucunga, Vista Alegre, Massau, Sacandica, Quipedro, Nsosso e Alto Zaza"
};

const MUNICIPAL_CATEGORIES = [
  {
    key: "arborizado",
    title: "Município mais arborizado",
    columns: { B: 2, C: 3, D: 4, E: 5 }
  },
  {
    key: "limpo",
    title: "Município mais limpo",
    columns: { B: 6, C: 7, D: 8, E: 9 }
  },
  {
    key: "biodiversidade",
    title: "Município que mais conserva a biodiversidade",
    columns: { B: 10, C: 11, D: 12, E: 13 }
  }
];

const SCHOOL_CATEGORIES = [
  { key: "escolaLimpa", title: "Escola mais limpa", column: 14 },
  { key: "espacoVerde", title: "Escola com melhor espaço verde", column: 15 },
  { key: "horta", title: "Escola com melhor horta escolar", column: 16 }
];

function paginaDashboard_() {
  return HtmlService
    .createHtmlOutputFromFile("index")
    .setTitle("II Gala Ecológica | Dashboard")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function getDashboardData() {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  const sheet = ss.getSheets()[0];

  const lastRow = sheet.getLastRow();

  const result = {
    success: true,
    updatedAt: new Date().toISOString(),
    spreadsheetName: ss.getName(),
    sheetName: sheet.getName(),
    totalResponses: 0,
    classes: {},
    schools: {}
  };

  Object.keys(CLASSES).forEach(code => {
    result.classes[code] = {
      name: CLASSES[code],
      categories: {}
    };
  });

  SCHOOL_CATEGORIES.forEach(category => {
    result.schools[category.key] = {
      title: category.title,
      totalVotes: 0,
      candidates: []
    };
  });

  if (lastRow < 2) return result;

  const rows = sheet
    .getRange(2, 1, lastRow - 1, 16)
    .getDisplayValues();

  function countVotes(column) {
    const counts = {};
    let total = 0;

    rows.forEach(row => {
      const name = String(row[column - 1] || "").trim();

      if (!name) return;

      counts[name] = (counts[name] || 0) + 1;
      total++;
    });

    return {
      totalVotes: total,
      candidates: Object.entries(counts)
        .map(([name, votes]) => ({
          name,
          votes,
          percentage: total ? Number((votes / total * 100).toFixed(1)) : 0
        }))
        .sort((a, b) => b.votes - a.votes || a.name.localeCompare(b.name, "pt"))
    };
  }

  result.totalResponses = rows.filter(row =>
    row.some(value => String(value).trim() !== "")
  ).length;

  MUNICIPAL_CATEGORIES.forEach(category => {
    Object.keys(CLASSES).forEach(code => {
      const data = countVotes(category.columns[code]);

      result.classes[code].categories[category.key] = {
        title: category.title,
        totalVotes: data.totalVotes,
        candidates: data.candidates
      };
    });
  });

  SCHOOL_CATEGORIES.forEach(category => {
    result.schools[category.key] = {
      title: category.title,
      ...countVotes(category.column)
    };
  });

  return result;
}

function testarDashboard() {
  const data = getDashboardData();

  Logger.log(JSON.stringify(data, null, 2));

  return data;
}


/* ================= API PARA O SITE ================= */
const MUN_CLASSE = {
  B: ["Maquela do Zombo", "Negage"],
  C: ["Damba", "Cangola", "Bembe"],
  D: ["Ambuíla", "Dange-Quitexe", "Milunga", "Mucaba", "Sanza Pombo", "Púri", "Quimbele", "Songo"],
  E: ["Nova Esperança", "Bungo", "Lucunga", "Vista Alegre", "Massau", "Sacandica", "Quipedro", "Nsosso", "Alto Zaza"]
};
const ESCOLAS = {
  esl: ["Instituto Técnico de Saúde", "Colégio Nº 14089 UGE do Mendembo", "Escola Primária Nº 14030 UGE – Pedreira", "Colégio Nº 14087 UGE – Catapa", "Escola Primária Nº 14027 UGE – Quilamba Kiaxi", "Complexo Escolar Nº 14065 – Quilumosso"],
  esv: ["Instituto Técnico Agrário de Negage", "Complexo Escolar Tungo Lulendo do Culo", "Colégio Nº 14087 UGE – Catapa", "Escola Primária Nº 14003 UGE – Mbemba Ngango", "Complexo Escolar Nº 14075 UGE – Quica", "Liceu Nº 14092 UGE do Uíge", "Liceu Nº 14097 UGE do Quilumosso"],
  hor: ["Centro Infantil do Kilumosso Centro", "Complexo Escolar Nº 14075 UGE – Quica", "Escola Primária 14040 UGE – Culo", "Escola Primária Nº 14044 UGE – Quigima II"]
};
const CAT_IDS = { arborizado: 'arb', limpo: 'lim', biodiversidade: 'bio', escolaLimpa: 'esl', espacoVerde: 'esv', horta: 'hor' };
const HDR = { arb: /arboriz/, lim: /municipio mais limpo/, bio: /biodivers/, esl: /escola mais limpa/, esv: /espaco verde/, hor: /horta/ };
const ABA_EXTRA = 'Votos_Importados', ABA_PUB = 'Resultados_Publicados';

function sem_(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
function chave_(s) { return sem_(s).replace(/n[º°]/g, '').replace(/[^a-z0-9]/g, ''); }
function canon_(resp, lista) {
  const k = chave_(resp); if (!k) return null;
  for (let i = 0; i < lista.length; i++) if (chave_(lista[i]) === k) return lista[i];
  if (k.length >= 5) for (let i = 0; i < lista.length; i++) { const c = chave_(lista[i]); if (c.indexOf(k) === 0 || k.indexOf(c) === 0) return lista[i]; }
  return null;
}
function output(data, cb) {
  const s = JSON.stringify(data);
  if (cb) return ContentService.createTextOutput(cb + '(' + s + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}
function contestas_() {
  const out = [];
  MUNICIPAL_CATEGORIES.forEach(function (cat) {
    Object.keys(CLASSES).forEach(function (cl) {
      const k = CAT_IDS[cat.key];
      out.push({ id: k + '_' + cl, nome: cat.title, tipo: 'mun', classe: cl, col: cat.columns[cl] - 1, lista: MUN_CLASSE[cl], hdr: new RegExp('classe ' + cl.toLowerCase() + '.*' + HDR[k].source) });
    });
  });
  SCHOOL_CATEGORIES.forEach(function (cat) {
    const k = CAT_IDS[cat.key]; out.push({ id: k, nome: cat.title, tipo: 'esc', classe: null, col: cat.column - 1, lista: ESCOLAS[k], hdr: HDR[k] });
  });
  return out;
}
function aba_(nome, cab) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID); let sh = ss.getSheetByName(nome);
  if (!sh) { sh = ss.insertSheet(nome, ss.getSheets().length); if (cab) sh.getRange(1, 1, 1, cab.length).setValues([cab]); }
  return sh;
}
function pub_() {
  try { const v = aba_(ABA_PUB).getRange('A1').getValue(); return v ? JSON.parse(v) : {}; } catch (e) { return {}; }
}
function extras_() {
  const sh = aba_(ABA_EXTRA, ['Data', 'ID', 'Categoria (id)', 'Categoria', 'Entidade', 'Votos', 'Origem', 'Nota', 'Anulado']);
  const n = sh.getLastRow(); if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, 9).getValues().filter(function (r) { return r[1] && String(r[8]).trim() === ''; })
    .map(function (r) { return { id: String(r[1]), contest: String(r[2]), label: String(r[4]), votes: Number(r[5]), origem: String(r[6]), nota: String(r[7]), ts: new Date(r[0]).getTime() }; });
}

function doGet(e) {
  const p = (e && e.parameter) || {}, cb = /^[\w.$]+$/.test(p.callback || '') ? p.callback : '';
  if (!p.acao && !cb) { try { return paginaDashboard_(); } catch (err) { /* sem página HTML: devolve JSON */ } }
  try {
    if (p.acao === 'pub') return output({ ok: true, pub: pub_() }, cb);
    return output(dados_(), cb);
  } catch (err) { return output({ error: String(err.message || err) }, cb); }
}

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.chave !== CHAVE_ADMIN) return output({ ok: false, error: 'chave inválida' });
    const acao = b.acao || 'pub';
    if (acao === 'pub') {
      aba_(ABA_PUB).getRange('A1').setValue(JSON.stringify(b.pub || {}));
    } else if (acao === 'extra_add') {
      const cs = contestas_(), sh = aba_(ABA_EXTRA, ['Data', 'ID', 'Categoria (id)', 'Categoria', 'Entidade', 'Votos', 'Origem', 'Nota', 'Anulado']), linhas = [];
      (b.itens || []).slice(0, 500).forEach(function (it) {
        const c = cs.filter(function (x) { return x.id === it.contest; })[0]; if (!c) throw new Error('categoria inválida: ' + it.contest);
        const lab = canon_(it.label, c.lista); if (!lab) throw new Error('entidade inválida em ' + c.id + ': ' + it.label);
        const v = parseInt(it.votes, 10); if (!(v > 0 && v <= 100000)) throw new Error('número de votos inválido');
        linhas.push([new Date(), Utilities.getUuid(), c.id, c.nome + (c.classe ? ' · Classe ' + c.classe : ''), lab, v, String(it.origem || '').slice(0, 60), String(it.nota || '').slice(0, 160), '']);
      });
      if (linhas.length) sh.getRange(sh.getLastRow() + 1, 1, linhas.length, 9).setValues(linhas);
    } else if (acao === 'extra_del') {
      const sh = aba_(ABA_EXTRA), n = sh.getLastRow();
      if (n > 1) { const ids = sh.getRange(2, 2, n - 1, 1).getValues(); for (let i = 0; i < ids.length; i++) if (String(ids[i][0]) === String(b.id)) { sh.getRange(i + 2, 9).setValue('ANULADO ' + Utilities.formatDate(new Date(), FUSO, 'dd/MM/yyyy HH:mm')); break; } }
    }
    CacheService.getScriptCache().remove('DADOS');
    return output({ ok: true });
  } catch (err) { return output({ ok: false, error: String(err.message || err) }); }
}

function dados_() {
  const cache = CacheService.getScriptCache(), c = cache.get('DADOS');
  if (c) return JSON.parse(c);
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID), sheet = ss.getSheets()[0], lastRow = sheet.getLastRow(), lastCol = Math.max(sheet.getLastColumn(), 16);
  const cab = sheet.getRange(1, 1, 1, lastCol).getDisplayValues()[0].map(sem_);
  const rows = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, lastCol).getDisplayValues() : [];
  const ts = lastRow > 1 ? sheet.getRange(2, 1, lastRow - 1, 1).getValues() : [];
  const ex = extras_(), cs = contestas_(), dias = {}, horas = []; for (let h = 0; h < 24; h++) horas.push(0);
  let total = 0;
  const cont = cs.map(function (ct) {
    let k = -1; cab.forEach(function (h, i) { if (k < 0 && ct.hdr.test(h)) k = i; }); if (k < 0) k = ct.col;
    const opt = {}, extra = {}, outros = {}; ct.lista.forEach(function (n) { opt[n] = 0; extra[n] = 0; });
    return { ct: ct, k: k, opt: opt, extra: extra, outros: outros };
  });
  rows.forEach(function (row, r) {
    if (!row.some(function (v) { return String(v).trim() !== ''; })) return;
    total++;
    cont.forEach(function (o) {
      const a = String(row[o.k] || '').trim(); if (!a) return;
      const cn = canon_(a, o.ct.lista); if (cn) o.opt[cn]++; else o.outros[a] = (o.outros[a] || 0) + 1;
    });
    const d = new Date(ts[r][0]);
    if (!isNaN(d)) { const key = Utilities.formatDate(d, FUSO, 'dd/MM'); dias[key] = (dias[key] || 0) + 1; horas[parseInt(Utilities.formatDate(d, FUSO, 'H'), 10)]++; }
  });
  ex.forEach(function (x) { cont.forEach(function (o) { if (o.ct.id === x.contest && o.extra[x.label] != null) o.extra[x.label] += x.votes; }); });
  const contests = cont.map(function (o) {
    const options = Object.keys(o.opt).map(function (l) { return { label: l, votes: o.opt[l], extra: o.extra[l] }; });
    return { id: o.ct.id, nome: o.ct.nome, tipo: o.ct.tipo, classe: o.ct.classe, total: options.reduce(function (s, x) { return s + x.votes; }, 0), options: options,
      outros: Object.keys(o.outros).map(function (l) { return { label: l, votes: o.outros[l] }; }).sort(function (a, b) { return b.votes - a.votes; }).slice(0, 10) };
  });
  const out = { ok: true, total: total, participantes: total, duplicados: 0, contests: contests, extras: ex,
    dias: { l: Object.keys(dias), v: Object.keys(dias).map(function (k) { return dias[k]; }) }, horas: horas, pub: pub_(), updatedAt: new Date().toISOString() };
  const js = JSON.stringify(out); if (js.length < 95000) cache.put('DADOS', js, 8);
  return out;
}

/** Execute uma vez no editor para autorizar o acesso à folha. */
function autorizar() { CacheService.getScriptCache().remove('DADOS'); Logger.log(JSON.stringify(dados_()).slice(0, 700)); }

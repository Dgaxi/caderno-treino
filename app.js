'use strict';
/* Caderno de Treino — v0.1 (só anotações)
   Dados: IndexedDB local, chave única "state". Nada sai do aparelho. */

const APP_VERSION = '0.1.0';

// ---------- catálogos ----------
const MUSCLES = [
  ['peitoral', 'Peitoral'], ['delt_ant', 'Deltoide anterior'], ['delt_lat', 'Deltoide lateral'],
  ['delt_post', 'Deltoide posterior'], ['triceps', 'Tríceps'], ['biceps', 'Bíceps'], ['antebraco', 'Antebraço'],
  ['dorsal', 'Dorsal (latíssimo)'], ['costas_media', 'Trapézio médio / romboides'], ['trapezio_sup', 'Trapézio superior'],
  ['lombar', 'Lombar (eretores)'], ['abdomen', 'Abdômen'], ['quadriceps', 'Quadríceps'],
  ['posterior_coxa', 'Posterior de coxa'], ['gluteo', 'Glúteo'], ['adutores', 'Adutores'], ['panturrilha', 'Panturrilha'],
];
const MUSCLE_NAME = Object.fromEntries(MUSCLES);
const STYLES = [
  ['convencional', 'Convencional'], ['cluster', 'Cluster'], ['drop', 'Drop-set'],
  ['restpause', 'Rest-pause'], ['myo', 'Myo-reps'], ['aquecimento', 'Aquecimento'],
];
const MULTI_BLOCK = new Set(['cluster', 'drop', 'restpause', 'myo']);

// Movimentos iniciais: [nome, músculos {id: peso}, variações] — "*" = conta peso corporal
const SEED = [
  ['Supino reto', { peitoral: 1, delt_ant: .5, triceps: .5 }, ['Barra livre', 'Halteres', 'Máquina', 'Smith']],
  ['Supino inclinado', { peitoral: 1, delt_ant: .5, triceps: .5 }, ['Barra livre', 'Halteres', 'Máquina', 'Smith']],
  ['Crucifixo', { peitoral: 1 }, ['Peck deck', 'Halteres', 'Crossover (cabo)']],
  ['Paralelas', { peitoral: 1, triceps: 1, delt_ant: .5 }, ['*Livre']],
  ['Desenvolvimento', { delt_ant: 1, delt_lat: .5, triceps: .5 }, ['Halteres', 'Barra', 'Máquina', 'Smith']],
  ['Elevação lateral', { delt_lat: 1 }, ['Halteres', 'Cabo', 'Máquina']],
  ['Crucifixo inverso', { delt_post: 1, costas_media: .5 }, ['Peck deck inverso', 'Halteres', 'Cabo']],
  ['Puxada', { dorsal: 1, costas_media: .5, biceps: .5 }, ['Polia alta (barra)', 'Triângulo', 'Máquina articulada']],
  ['Barra fixa', { dorsal: 1, costas_media: .5, biceps: .5 }, ['*Pronada', '*Supinada', '*Neutra']],
  ['Remada', { dorsal: 1, costas_media: 1, biceps: .5, delt_post: .5 }, ['Curvada (barra)', 'Cavalinho', 'Baixa no cabo', 'Máquina', 'Unilateral halter']],
  ['Encolhimento', { trapezio_sup: 1 }, ['Halteres', 'Barra', 'Máquina']],
  ['Rosca direta', { biceps: 1, antebraco: .5 }, ['Barra W', 'Barra reta', 'Halteres', 'Cabo']],
  ['Rosca martelo', { biceps: 1, antebraco: .5 }, ['Halteres', 'Corda no cabo']],
  ['Tríceps na polia', { triceps: 1 }, ['Corda', 'Barra reta', 'Barra V']],
  ['Tríceps acima da cabeça', { triceps: 1 }, ['Testa (barra W)', 'Francês (halter)', 'Cabo overhead']],
  ['Agachamento', { quadriceps: 1, gluteo: .5, adutores: .5 }, ['Barra livre', 'Smith', 'Hack', 'Pêndulo']],
  ['Leg press', { quadriceps: 1, gluteo: .5, adutores: .5 }, ['45°', 'Horizontal']],
  ['Cadeira extensora', { quadriceps: 1 }, ['Máquina']],
  ['Afundo / Búlgaro', { quadriceps: 1, gluteo: 1, adutores: .5 }, ['Búlgaro (halteres)', 'Passada', 'Smith']],
  ['Stiff / RDL', { posterior_coxa: 1, gluteo: 1, lombar: .5 }, ['Barra', 'Halteres']],
  ['Levantamento terra', { gluteo: 1, posterior_coxa: 1, lombar: 1, quadriceps: .5, costas_media: .5, trapezio_sup: .5, antebraco: .5 }, ['Convencional', 'Sumô', 'Trap bar']],
  ['Flexão de joelho', { posterior_coxa: 1 }, ['Mesa flexora (deitado)', 'Cadeira flexora (sentado)', 'Em pé']],
  ['Elevação pélvica', { gluteo: 1, posterior_coxa: .5 }, ['Barra', 'Máquina', 'Smith']],
  ['Cadeira abdutora', { gluteo: 1 }, ['Máquina']],
  ['Cadeira adutora', { adutores: 1 }, ['Máquina']],
  ['Panturrilha', { panturrilha: 1 }, ['Em pé (máquina)', 'Sentado', 'No leg press']],
  ['Abdominal', { abdomen: 1 }, ['Crunch na polia', 'Máquina', '*Elevação de pernas', '*Solo']],
];

// ---------- utilidades ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const fmtKg = n => n == null ? '' : String(Math.round(n * 100) / 100).replace('.', ',');
const todayISO = () => new Date().toLocaleDateString('sv');
const fmtDate = iso => new Date(iso + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
const byName = (a, b) => a.name.localeCompare(b.name, 'pt-BR');
const styleName = k => (STYLES.find(s => s[0] === k) || [k, k])[1];
const opt = (val, label, sel) => `<option value="${esc(val)}"${sel ? ' selected' : ''}>${esc(label)}</option>`;

function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.hidden = false;
  clearTimeout(toast.t); toast.t = setTimeout(() => (t.hidden = true), 1800);
}

// ---------- armazenamento ----------
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('caderno-treino', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  get(k) {
    return new Promise((res, rej) => {
      const r = this.db.transaction('kv').objectStore('kv').get(k);
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
  },
  set(k, v) {
    return new Promise((res, rej) => {
      const t = this.db.transaction('kv', 'readwrite');
      t.objectStore('kv').put(v, k);
      t.oncomplete = () => res(); t.onerror = () => rej(t.error);
    });
  },
};

let S; // estado completo
function save() {
  return DB.set('state', S).catch(e => { console.error(e); alert('Erro ao salvar: ' + e.message); });
}
function seedState() {
  const st = { schema: 1, settings: { bodyweight: null }, movements: [], variations: [], plans: [], sessions: [], sets: [] };
  for (const [name, muscles, vars] of SEED) {
    const m = { id: uid(), name, muscles: { ...muscles } };
    st.movements.push(m);
    for (const v of vars) {
      const bw = v.startsWith('*');
      st.variations.push({ id: uid(), movementId: m.id, name: bw ? v.slice(1) : v, bodyweight: bw });
    }
  }
  return st;
}
function migrate() {
  S.settings ||= { bodyweight: null };
  for (const k of ['movements', 'variations', 'plans', 'sessions', 'sets']) S[k] ||= [];
}

// ---------- consultas ----------
const mov = id => S.movements.find(m => m.id === id);
const vari = id => S.variations.find(v => v.id === id);
const varsOf = mid => S.variations.filter(v => v.movementId === mid);
const sess = id => S.sessions.find(s => s.id === id);
const plan = id => S.plans.find(p => p.id === id);
const activeSession = () => S.sessions.find(s => !s.endedAt);
const setsOfSession = sid => S.sets.filter(x => x.sessionId === sid).sort((a, b) => a.ts - b.ts);

function blockText(b, bwVar) {
  const load = bwVar ? (b.kg ? 'PC+' + fmtKg(b.kg) : 'PC') : fmtKg(b.kg);
  return `${load}×${b.reps ?? '?'}`;
}
function setText(x) {
  const bw = x.bw != null;
  return x.blocks.map(b => blockText(b, bw)).join(' + ');
}
function lastSetFor(variationId) {
  let best = null;
  for (const x of S.sets) if (x.variationId === variationId && x.style !== 'aquecimento' && (!best || x.ts > best.ts)) best = x;
  return best;
}
// séries da sessão anterior mais recente nesta variação (antes de "beforeTs")
function previousOn(variationId, excludeSid, beforeTs) {
  const prev = S.sets.filter(x => x.variationId === variationId && x.sessionId !== excludeSid && x.ts < beforeTs);
  if (!prev.length) return null;
  const lastSid = prev.reduce((a, b) => (b.ts > a.ts ? b : a)).sessionId;
  return { date: sess(lastSid)?.date, sets: prev.filter(x => x.sessionId === lastSid).sort((a, b) => a.ts - b.ts) };
}
function muscleSummary(m) {
  return Object.entries(m.muscles || {}).sort((a, b) => b[1] - a[1])
    .map(([k, w]) => `${MUSCLE_NAME[k] || k} ${fmtKg(w)}`).join(' · ') || 'sem músculos definidos';
}
function variationOptions(mid, selected, withNew) {
  return varsOf(mid).map(v => opt(v.id, v.name + (v.bodyweight ? ' (peso corporal)' : ''), v.id === selected)).join('')
    + (withNew ? opt('__new', '+ Nova variação / equipamento…') : '');
}
function movementOptions(selected) {
  return [...S.movements].sort(byName).map(m => opt(m.id, m.name, m.id === selected)).join('');
}
const styleOptions = sel => STYLES.map(([k, n]) => opt(k, n, k === sel)).join('');

// ---------- roteamento ----------
function render() {
  const [page = 'treino', id] = location.hash.replace(/^#\/?/, '').split('/');
  const tab = { sessao: 'historico', ficha: 'fichas', exercicio: 'exercicios' }[page] || page;
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  const views = { treino: viewTreino, sessao: viewSession, historico: viewHistorico, fichas: viewFichas, ficha: viewFicha, exercicios: viewExercicios, exercicio: viewExercicio, dados: viewDados };
  const html = (views[page] || viewTreino)(id);
  const y = window.scrollY;
  $('#main').innerHTML = html;
  if (render.keepScroll) window.scrollTo(0, y); else window.scrollTo(0, 0);
  render.keepScroll = false;
}
function rerender() { render.keepScroll = true; render(); }
window.addEventListener('hashchange', render);

// ---------- telas ----------
function viewTreino() {
  const a = activeSession();
  if (a) return viewSession(a.id);
  const done = S.sessions.filter(s => s.endedAt).sort((a, b) => b.startedAt - a.startedAt);
  const last = done[0];
  let nextId = S.plans[0]?.id;
  const lastPlanIdx = last ? S.plans.findIndex(p => p.id === last.planId) : -1;
  if (lastPlanIdx >= 0 && S.plans.length) nextId = S.plans[(lastPlanIdx + 1) % S.plans.length].id;
  return `<h1>Treino</h1>
    ${last ? `<p class="muted">Último: ${esc(plan(last.planId)?.name || 'Treino livre')} · ${fmtDate(last.date)}</p>` : ''}
    ${S.plans.length ? S.plans.map(p => `
      <button class="full ${p.id === nextId ? 'primary' : ''}" style="margin-bottom:8px" data-act="start" data-id="${p.id}">
        Iniciar ${esc(p.name)} <span class="muted" style="margin-left:6px;${p.id === nextId ? 'color:inherit;opacity:.7' : ''}">${p.items.length} exercícios</span>
      </button>`).join('')
      : `<div class="card empty">Você ainda não tem ficha.<br><br><a class="btn" href="#/fichas">Criar uma ficha</a></div>`}
    <button class="full ghost" data-act="start">Treino livre (sem ficha)</button>`;
}

function viewSession(id) {
  const s = sess(id);
  if (!s) return `<div class="empty">Treino não encontrado.</div>`;
  const active = !s.endedAt;
  const sets = setsOfSession(s.id);
  const p = plan(s.planId);
  const items = s.items.map((it, idx) => {
    const m = mov(it.movementId);
    const mine = sets.filter(x => x.itemId === it.id);
    const prev = previousOn(it.variationId, s.id, mine[0]?.ts ?? (active ? Infinity : s.startedAt + 1));
    return `<div class="card ex">
      <div class="row between"><h3 class="grow">${idx + 1}. ${esc(m?.name || '?')}</h3>
        <button class="icon" data-act="item-menu" data-sid="${s.id}" data-id="${it.id}" aria-label="Opções">⋯</button></div>
      <select class="var" data-chg="item-var" data-sid="${s.id}" data-id="${it.id}">${variationOptions(it.movementId, it.variationId, true)}</select>
      ${it.target || it.style !== 'convencional' ? `<div class="meta">Meta: ${esc(it.target || '—')} · ${styleName(it.style)}</div>` : ''}
      ${it.note ? `<div class="meta">📝 ${esc(it.note)}</div>` : ''}
      ${prev ? `<div class="meta">Anterior (${fmtDate(prev.date)}): ${prev.sets.map(x => esc(setText(x))).join(' · ')}</div>` : ''}
      <div class="sets">${mine.map((x, i) => `
        <button class="set" data-act="edit-set" data-sid="${s.id}" data-id="${x.id}">
          <span class="n">${i + 1}</span><span class="v">${esc(setText(x))}</span>
          <span class="tags">${x.style !== 'convencional' ? `<span class="tag">${styleName(x.style)}</span>` : ''}
          ${x.variationId !== it.variationId ? `<span class="tag">${esc(vari(x.variationId)?.name)}</span>` : ''}
          ${x.rir != null ? `<span class="tag">RIR ${x.rir}</span>` : ''}${x.note ? '<span class="tag">📝</span>' : ''}</span>
        </button>`).join('')}</div>
      <button class="full primary" data-act="add-set" data-sid="${s.id}" data-id="${it.id}">+ Série</button>
    </div>`;
  }).join('');
  return `<div class="row between"><h1 class="grow">${esc(p?.name || 'Treino livre')}</h1>
      ${active ? '' : '<a class="btn small" href="#/historico">← Voltar</a>'}</div>
    <div class="sess-head">
      <span class="tag">${fmtDate(s.date)}</span>
      ${active ? '<span class="tag" style="color:var(--accent)">● em andamento</span>' : ''}
      <button class="small" data-act="edit-bw" data-sid="${s.id}">Peso corporal: ${s.bodyweight ? fmtKg(s.bodyweight) + ' kg' : 'definir'}</button>
      <button class="small" data-act="edit-date" data-sid="${s.id}">Data</button>
    </div>
    ${items || '<div class="card empty">Nenhum exercício. Adicione abaixo.</div>'}
    <button class="full ghost" data-act="add-item" data-sid="${s.id}">+ Adicionar exercício</button>
    <label class="field"><span>Observações do treino</span>
      <textarea data-chg="sess-note" data-sid="${s.id}" placeholder="Sono, energia, dor, academia…">${esc(s.notes)}</textarea></label>
    ${active
      ? `<button class="full primary" data-act="finish" data-sid="${s.id}">Finalizar treino</button>
         <button class="full danger" style="margin-top:8px" data-act="del-session" data-sid="${s.id}">Descartar treino</button>`
      : `<div class="actions"><button data-act="reopen" data-sid="${s.id}">Reabrir</button>
         <button class="danger" data-act="del-session" data-sid="${s.id}">Excluir treino</button></div>`}`;
}

function viewHistorico() {
  const list = [...S.sessions].sort((a, b) => b.startedAt - a.startedAt);
  if (!list.length) return `<h1>Histórico</h1><div class="card empty">Nenhum treino registrado ainda.</div>`;
  return `<h1>Histórico</h1>` + list.map(s => {
    const n = S.sets.filter(x => x.sessionId === s.id && x.style !== 'aquecimento').length;
    const mins = s.endedAt ? Math.round((s.endedAt - s.startedAt) / 60000) : null;
    return `<a class="list-item" href="#/sessao/${s.id}"><div class="grow">
        <div>${esc(plan(s.planId)?.name || 'Treino livre')}</div>
        <div class="muted">${fmtDate(s.date)} · ${n} séries${mins != null && mins < 600 ? ` · ${mins} min` : ''}${!s.endedAt ? ' · em andamento' : ''}</div>
      </div><span class="muted">›</span></a>`;
  }).join('');
}

function viewFichas() {
  return `<h1>Fichas</h1>
    ${S.plans.map(p => `<a class="list-item" href="#/ficha/${p.id}"><div class="grow"><div>${esc(p.name)}</div>
      <div class="muted">${p.items.map(i => esc(mov(i.movementId)?.name)).join(', ') || 'vazia'}</div></div><span class="muted">›</span></a>`).join('')
      || '<div class="card empty">Monte sua ficha (ex.: "A — Peito/Tríceps").</div>'}
    <button class="full primary" data-act="plan-new">+ Nova ficha</button>`;
}

function viewFicha(id) {
  const p = plan(id);
  if (!p) return `<div class="empty">Ficha não encontrada.</div>`;
  return `<div class="row between"><h1 class="grow">Editar ficha</h1><a class="btn small" href="#/fichas">← Fichas</a></div>
    <label class="field"><span>Nome</span><input data-chg="plan-name" data-id="${p.id}" value="${esc(p.name)}"></label>
    ${p.items.map((it, i) => `<div class="card">
      <div class="row between"><strong class="grow">${i + 1}.</strong>
        <button class="icon" data-act="pi-move" data-id="${p.id}" data-i="${i}" data-d="-1">↑</button>
        <button class="icon" data-act="pi-move" data-id="${p.id}" data-i="${i}" data-d="1">↓</button>
        <button class="icon" data-act="pi-del" data-id="${p.id}" data-i="${i}">🗑</button></div>
      <label class="field"><span>Exercício</span><select data-chg="pi-mov" data-id="${p.id}" data-i="${i}">${movementOptions(it.movementId)}</select></label>
      <label class="field"><span>Equipamento / variação</span><select data-chg="pi-var" data-id="${p.id}" data-i="${i}">${variationOptions(it.movementId, it.variationId, true)}</select></label>
      <div class="row">
        <label class="field grow"><span>Meta</span><input data-chg="pi-target" data-id="${p.id}" data-i="${i}" value="${esc(it.target)}" placeholder="3×8-10"></label>
        <label class="field grow"><span>Estilo</span><select data-chg="pi-style" data-id="${p.id}" data-i="${i}">${styleOptions(it.style)}</select></label>
      </div>
      <label class="field"><span>Nota</span><input data-chg="pi-note" data-id="${p.id}" data-i="${i}" value="${esc(it.note)}" placeholder="ex.: banco na posição 4"></label>
    </div>`).join('')}
    <button class="full ghost" data-act="add-item" data-pid="${p.id}">+ Adicionar exercício</button>
    <button class="full danger" style="margin-top:20px" data-act="plan-del" data-id="${p.id}">Excluir ficha</button>`;
}

function viewExercicios() {
  return `<h1>Exercícios</h1>
    <input type="search" id="ex-search" placeholder="Buscar…" style="margin-bottom:10px">
    <div id="ex-list">${[...S.movements].sort(byName).map(m => `
      <a class="list-item" href="#/exercicio/${m.id}" data-name="${esc(m.name.toLowerCase())}"><div class="grow">
        <div>${esc(m.name)}</div><div class="muted">${esc(muscleSummary(m))}</div>
        <div class="muted">${varsOf(m.id).map(v => esc(v.name)).join(' · ')}</div></div><span class="muted">›</span></a>`).join('')}</div>
    <button class="full primary" data-act="mv-new">+ Novo exercício</button>`;
}

function viewExercicio(id) {
  const m = mov(id);
  if (!m) return `<div class="empty">Exercício não encontrado.</div>`;
  const weights = [0, .25, .5, .75, 1];
  return `<div class="row between"><h1 class="grow">Exercício</h1><a class="btn small" href="#/exercicios">← Lista</a></div>
    <label class="field"><span>Nome</span><input data-chg="mv-name" data-id="${m.id}" value="${esc(m.name)}"></label>
    <h2 style="margin-top:18px">Equipamentos / variações</h2>
    <p class="muted">A progressão de carga é acompanhada por variação (cada máquina tem sua própria carga).</p>
    ${varsOf(m.id).map(v => `<div class="card"><div class="row">
        <input class="grow" data-chg="var-name" data-id="${v.id}" value="${esc(v.name)}">
        <button class="icon" data-act="var-del" data-id="${v.id}">🗑</button></div>
        <label class="row" style="margin-top:8px;gap:10px"><input type="checkbox" style="width:22px;min-height:22px" data-chg="var-bw" data-id="${v.id}"${v.bodyweight ? ' checked' : ''}>
        <span>Conta peso corporal (carga = peso corporal + extra)</span></label></div>`).join('')}
    <button class="full ghost" data-act="var-add" data-id="${m.id}">+ Variação / equipamento</button>
    <h2 style="margin-top:18px">Músculos recrutados</h2>
    <p class="muted">Peso usado na contagem de volume: 1 = principal, 0,5 = secundário. Uma série conta esse valor para cada músculo.</p>
    <div class="card">${MUSCLES.map(([k, n]) => {
      const w = m.muscles[k] || 0;
      return `<div class="mus${w ? ' on' : ''}"><span>${n}</span>
        <select data-chg="mus" data-id="${m.id}" data-m="${k}">${weights.map(x => opt(x, x ? fmtKg(x) : '—', x === w)).join('')}</select></div>`;
    }).join('')}</div>
    <button class="full danger" style="margin-top:20px" data-act="mv-del" data-id="${m.id}">Excluir exercício</button>`;
}

function viewDados() {
  const nSets = S.sets.length, nBlocks = S.sets.reduce((a, x) => a + x.blocks.length, 0);
  return `<h1>Dados</h1>
    <div class="card">
      <label class="field"><span>Peso corporal atual (kg) — usado em novos treinos</span>
        <input inputmode="decimal" data-chg="set-bw" value="${fmtKg(S.settings.bodyweight)}" placeholder="ex.: 80"></label>
    </div>
    <div class="card stack">
      <h2>Exportar</h2>
      <p class="muted">${S.sessions.length} treinos · ${nSets} séries · ${nBlocks} blocos registrados</p>
      <button class="full primary" data-act="exp-csv">Exportar CSV (para planilha / Python)</button>
      <button class="full" data-act="exp-json">Backup completo (JSON)</button>
      <p class="muted">CSV: uma linha por bloco, separador “;” e vírgula decimal. No pandas:<br>
        <code>pd.read_csv(f, sep=';', decimal=',')</code></p>
    </div>
    <div class="card stack">
      <h2>Restaurar backup</h2>
      <p class="muted">Substitui todos os dados atuais pelo arquivo JSON.</p>
      <input type="file" accept="application/json,.json" data-chg="imp">
    </div>
    <div class="card"><p class="muted" id="persist">Verificando armazenamento…</p>
      <p class="muted">Os dados ficam só neste celular. Faça backup de vez em quando: limpar os dados do Chrome apaga tudo.</p>
      <p class="muted">Versão ${APP_VERSION}</p></div>`;
}

// ---------- modal ----------
let M = null;
function openModal(html) { const el = $('#modal'); el.innerHTML = `<div class="sheet">${html}</div>`; el.hidden = false; }
function closeModal() { const el = $('#modal'); el.hidden = true; el.innerHTML = ''; M = null; }

// --- série ---
function openSetModal(sessionId, itemId, setId) {
  const s = sess(sessionId);
  const existing = setId ? S.sets.find(x => x.id === setId) : null;
  const item = s.items.find(i => i.id === (existing?.itemId || itemId));
  const variationId = existing?.variationId || item.variationId;
  const today = setsOfSession(sessionId).filter(x => x.itemId === item.id && x.variationId === variationId);
  const lastToday = today[today.length - 1];
  const ref = existing || lastToday || lastSetFor(variationId);
  const style = existing?.style || lastToday?.style || item.style || 'convencional';
  let blocks = (ref?.blocks || [{ kg: null, reps: null }]).map(b => ({ ...b }));
  if (!existing && !MULTI_BLOCK.has(style)) blocks = blocks.slice(0, 1);
  M = { kind: 'set', sessionId, itemId: item.id, setId, variationId, movementId: existing?.movementId || item.movementId,
    style, blocks, rir: existing?.rir ?? null, note: existing?.note || '' };
  renderSetModal();
}
function readSetModal() {
  document.querySelectorAll('#modal input.kg').forEach(i => (M.blocks[+i.dataset.i].kg = num(i.value)));
  document.querySelectorAll('#modal input.reps').forEach(i => (M.blocks[+i.dataset.i].reps = num(i.value)));
  const n = $('#modal input.note'); if (n) M.note = n.value;
}
function renderSetModal(focusLast) {
  const v = vari(M.variationId), m = mov(M.movementId), s = sess(M.sessionId);
  const bw = v?.bodyweight;
  const multi = M.blocks.length > 1;
  const hints = {
    cluster: 'Cluster: anote cada mini-bloco com sua carga e reps.',
    drop: 'Drop-set: um bloco por queda de carga.',
    restpause: 'Rest-pause: um bloco por mini-série após a pausa.',
    myo: 'Myo-reps: primeiro bloco = série de ativação, depois as mini-séries.',
    aquecimento: 'Séries de aquecimento ficam fora da contagem de volume.',
  };
  openModal(`
    <h2>${esc(m?.name)}</h2><div class="muted">${esc(v?.name || '')}</div>
    <div class="chips">${STYLES.map(([k, n]) => `<button class="chip ${M.style === k ? 'on' : ''}" data-act="m-style" data-v="${k}">${n}</button>`).join('')}</div>
    ${hints[M.style] ? `<div class="hint">${hints[M.style]}</div>` : ''}
    ${bw ? `<div class="hint">Peso corporal: <b>${s.bodyweight ? fmtKg(s.bodyweight) + ' kg' : 'não definido'}</b>. Informe só a carga extra (vazio = sem carga).</div>` : ''}
    ${M.blocks.map((b, i) => `<div class="brow">
      <span class="bl">${multi ? i + 1 : ''}</span>
      <label><input class="kg" data-i="${i}" inputmode="decimal" autocomplete="off" value="${fmtKg(b.kg)}" placeholder="${bw ? 'extra' : '0'}"><span>kg</span></label>
      <label><input class="reps" data-i="${i}" inputmode="numeric" autocomplete="off" value="${b.reps ?? ''}" placeholder="0"><span>reps</span></label>
      ${multi ? `<button class="x" data-act="m-delblock" data-i="${i}">×</button>` : '<span></span>'}
    </div>`).join('')}
    <button class="full ghost" data-act="m-addblock">+ Bloco</button>
    <div class="field"><span class="muted" style="font-size:13px">RIR (repetições na reserva) — opcional</span>
      <div class="chips">${[null, 0, 1, 2, 3, 4, 5].map(r => `<button class="chip ${M.rir === r ? 'on' : ''}" data-act="m-rir" data-v="${r ?? ''}">${r == null ? '—' : r === 5 ? '5+' : r}</button>`).join('')}</div></div>
    <input class="note" placeholder="Observação (opcional)" value="${esc(M.note)}">
    <div class="actions">
      ${M.setId ? '<button class="danger" data-act="m-delset">Excluir</button>' : ''}
      <button data-act="close">Cancelar</button>
      <button class="primary" data-act="m-saveset">Salvar</button>
    </div>`);
  if (focusLast) { const r = document.querySelectorAll('#modal input.reps'); r[r.length - 1]?.focus(); }
}
async function saveSetModal() {
  readSetModal();
  const v = vari(M.variationId), s = sess(M.sessionId);
  const blocks = M.blocks.filter(b => b.reps != null || b.kg != null);
  if (!blocks.length || blocks.some(b => b.reps == null)) return alert('Informe as repetições de cada bloco.');
  if (!v.bodyweight && blocks.some(b => b.kg == null)) return alert('Informe a carga de cada bloco.');
  if (v.bodyweight && !s.bodyweight) {
    const bw = num(prompt('Seu peso corporal hoje (kg):', fmtKg(S.settings.bodyweight)));
    if (!bw) return;
    s.bodyweight = bw; S.settings.bodyweight = bw;
  }
  const existing = M.setId && S.sets.find(x => x.id === M.setId);
  const data = { sessionId: M.sessionId, itemId: M.itemId, movementId: M.movementId, variationId: M.variationId,
    style: M.style, blocks: blocks.map(b => ({ kg: b.kg ?? 0, reps: b.reps })), rir: M.rir, note: M.note.trim(),
    bw: v.bodyweight ? s.bodyweight : null };
  if (existing) Object.assign(existing, data);
  else S.sets.push({ id: uid(), ts: Date.now(), ...data });
  await save(); closeModal(); rerender(); toast(existing ? 'Série atualizada' : 'Série salva');
}

// --- adicionar / trocar exercício ---
function openItemModal(ctx) {
  const first = [...S.movements].sort(byName)[0];
  M = { kind: 'item', ...ctx };
  const cur = ctx.mode === 'swap' ? sess(ctx.sessionId).items.find(i => i.id === ctx.itemId) : null;
  const mid = cur?.movementId || first?.id;
  openModal(`<h2>${ctx.mode === 'swap' ? 'Trocar exercício' : 'Adicionar exercício'}</h2>
    <label class="field"><span>Exercício</span><select id="mi-mov" data-chg="mi-mov">${movementOptions(mid)}</select></label>
    <label class="field"><span>Equipamento / variação</span><select id="mi-var">${variationOptions(mid, cur?.variationId)}</select></label>
    ${ctx.mode !== 'swap' ? `<div class="row">
      <label class="field grow"><span>Meta</span><input id="mi-target" placeholder="3×8-10"></label>
      <label class="field grow"><span>Estilo</span><select id="mi-style">${styleOptions('convencional')}</select></label></div>` : ''}
    <p class="muted">Não achou? Cadastre na aba Exercícios.</p>
    <div class="actions"><button data-act="close">Cancelar</button><button class="primary" data-act="mi-save">${ctx.mode === 'swap' ? 'Trocar' : 'Adicionar'}</button></div>`);
}
async function saveItemModal() {
  const movementId = $('#mi-mov').value, variationId = $('#mi-var').value;
  const target = $('#mi-target')?.value.trim() || '', style = $('#mi-style')?.value || 'convencional';
  if (!movementId || !variationId) return;
  if (M.mode === 'plan') plan(M.planId).items.push({ id: uid(), movementId, variationId, target, style, note: '' });
  else if (M.mode === 'session') sess(M.sessionId).items.push({ id: uid(), movementId, variationId, target, style, note: '', planItemId: null });
  else if (M.mode === 'swap') {
    const s = sess(M.sessionId), idx = s.items.findIndex(i => i.id === M.itemId), it = s.items[idx];
    if (S.sets.some(x => x.itemId === it.id)) // já tem séries: mantém o antigo e insere o novo logo abaixo
      s.items.splice(idx + 1, 0, { ...it, id: uid(), movementId, variationId, planItemId: null });
    else Object.assign(it, { movementId, variationId });
  }
  await save(); closeModal(); rerender();
}

function openItemMenu(sid, itemId) {
  const s = sess(sid), it = s.items.find(i => i.id === itemId);
  const canAddToPlan = s.planId && plan(s.planId) && !it.planItemId;
  M = { kind: 'menu', sid, itemId };
  openModal(`<h2>${esc(mov(it.movementId)?.name)}</h2><div class="menu" style="margin-top:12px">
    <button data-act="im-swap">🔁 Trocar exercício</button>
    <button data-act="im-move" data-d="-1">↑ Mover para cima</button>
    <button data-act="im-move" data-d="1">↓ Mover para baixo</button>
    ${canAddToPlan ? `<button data-act="im-toplan">📋 Incluir na ficha ${esc(plan(s.planId).name)}</button>` : ''}
    <button class="danger" data-act="im-del">Remover do treino</button>
    <button data-act="close">Fechar</button></div>`);
}

// ---------- ações (cliques) ----------
const ACT = {
  close: closeModal,
  async start(d) {
    const p = d.id ? plan(d.id) : null;
    S.sessions.push({ id: uid(), date: todayISO(), startedAt: Date.now(), endedAt: null, planId: p?.id || null,
      bodyweight: S.settings.bodyweight, notes: '',
      items: (p?.items || []).map(it => ({ id: uid(), movementId: it.movementId, variationId: it.variationId, target: it.target, style: it.style, note: it.note, planItemId: it.id })) });
    await save(); location.hash = '#/treino'; render();
  },
  async finish(d) {
    if (!confirm('Finalizar o treino?')) return;
    sess(d.sid).endedAt = Date.now(); await save(); toast('Treino salvo 💪'); location.hash = '#/sessao/' + d.sid;
  },
  async reopen(d) {
    if (activeSession()) return alert('Já existe um treino em andamento. Finalize-o antes.');
    sess(d.sid).endedAt = null; await save(); location.hash = '#/treino';
  },
  async 'del-session'(d) {
    const n = S.sets.filter(x => x.sessionId === d.sid).length;
    if (!confirm(`Excluir este treino e ${n} série(s)? Não dá para desfazer.`)) return;
    S.sets = S.sets.filter(x => x.sessionId !== d.sid);
    S.sessions = S.sessions.filter(s => s.id !== d.sid);
    await save(); location.hash = '#/historico'; render();
  },
  async 'edit-bw'(d) {
    const s = sess(d.sid);
    const v = prompt('Peso corporal (kg):', fmtKg(s.bodyweight ?? S.settings.bodyweight));
    if (v == null) return;
    const bw = num(v); if (!bw) return;
    s.bodyweight = bw; S.settings.bodyweight = bw;
    S.sets.forEach(x => { if (x.sessionId === s.id && x.bw != null) x.bw = bw; });
    await save(); rerender();
  },
  async 'edit-date'(d) {
    const s = sess(d.sid);
    const v = prompt('Data do treino (AAAA-MM-DD):', s.date);
    if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v.trim())) return;
    s.date = v.trim(); await save(); rerender();
  },
  'add-set': d => openSetModal(d.sid, d.id),
  'edit-set': d => openSetModal(d.sid, null, d.id),
  'add-item': d => openItemModal(d.pid ? { mode: 'plan', planId: d.pid } : { mode: 'session', sessionId: d.sid }),
  'item-menu': d => openItemMenu(d.sid, d.id),
  'mi-save': saveItemModal,
  'im-swap': () => { const { sid, itemId } = M; openItemModal({ mode: 'swap', sessionId: sid, itemId }); },
  async 'im-move'(d) {
    const s = sess(M.sid), i = s.items.findIndex(x => x.id === M.itemId), j = i + +d.d;
    if (j >= 0 && j < s.items.length) [s.items[i], s.items[j]] = [s.items[j], s.items[i]];
    await save(); closeModal(); rerender();
  },
  async 'im-toplan'() {
    const s = sess(M.sid), it = s.items.find(x => x.id === M.itemId), p = plan(s.planId);
    const pi = { id: uid(), movementId: it.movementId, variationId: it.variationId, target: it.target || '', style: it.style || 'convencional', note: it.note || '' };
    p.items.push(pi); it.planItemId = pi.id;
    await save(); closeModal(); toast('Incluído na ficha');
  },
  async 'im-del'() {
    const s = sess(M.sid), n = S.sets.filter(x => x.itemId === M.itemId).length;
    if (n && !confirm(`Esse exercício tem ${n} série(s) registradas. Remover e apagar as séries?`)) return;
    S.sets = S.sets.filter(x => x.itemId !== M.itemId);
    s.items = s.items.filter(x => x.id !== M.itemId);
    await save(); closeModal(); rerender();
  },
  // modal de série
  'm-style'(d) { readSetModal(); M.style = d.v; renderSetModal(); },
  'm-rir'(d) { readSetModal(); M.rir = d.v === '' ? null : +d.v; renderSetModal(); },
  'm-addblock'() { readSetModal(); const l = M.blocks[M.blocks.length - 1]; M.blocks.push({ kg: l?.kg ?? null, reps: l?.reps ?? null });
    if (M.style === 'convencional') M.style = 'cluster'; renderSetModal(true); },
  'm-delblock'(d) { readSetModal(); M.blocks.splice(+d.i, 1); renderSetModal(); },
  'm-saveset': saveSetModal,
  async 'm-delset'() {
    if (!confirm('Excluir esta série?')) return;
    S.sets = S.sets.filter(x => x.id !== M.setId); await save(); closeModal(); rerender();
  },
  // fichas
  async 'plan-new'() {
    const name = prompt('Nome da ficha (ex.: A — Peito e tríceps):'); if (!name?.trim()) return;
    const p = { id: uid(), name: name.trim(), items: [] }; S.plans.push(p);
    await save(); location.hash = '#/ficha/' + p.id;
  },
  async 'plan-del'(d) {
    if (!confirm('Excluir esta ficha? Os treinos já registrados continuam no histórico.')) return;
    S.plans = S.plans.filter(p => p.id !== d.id); await save(); location.hash = '#/fichas';
  },
  async 'pi-move'(d) {
    const it = plan(d.id).items, i = +d.i, j = i + +d.d;
    if (j >= 0 && j < it.length) [it[i], it[j]] = [it[j], it[i]];
    await save(); rerender();
  },
  async 'pi-del'(d) { if (!confirm('Remover da ficha?')) return; plan(d.id).items.splice(+d.i, 1); await save(); rerender(); },
  // exercícios
  async 'mv-new'() {
    const name = prompt('Nome do exercício (movimento):'); if (!name?.trim()) return;
    const m = { id: uid(), name: name.trim(), muscles: {} }; S.movements.push(m);
    const vn = prompt('Primeiro equipamento / variação:', 'Máquina') || 'Padrão';
    S.variations.push({ id: uid(), movementId: m.id, name: vn.trim(), bodyweight: false });
    await save(); location.hash = '#/exercicio/' + m.id;
  },
  async 'mv-del'(d) {
    if (S.sets.some(x => x.movementId === d.id)) return alert('Esse exercício tem séries registradas e não pode ser excluído.');
    if (S.plans.some(p => p.items.some(i => i.movementId === d.id))) return alert('Esse exercício está em uma ficha. Remova da ficha primeiro.');
    if (!confirm('Excluir exercício?')) return;
    S.movements = S.movements.filter(m => m.id !== d.id); S.variations = S.variations.filter(v => v.movementId !== d.id);
    await save(); location.hash = '#/exercicios';
  },
  async 'var-add'(d) {
    const name = prompt('Nome do equipamento / variação (ex.: Máquina Hammer):'); if (!name?.trim()) return;
    S.variations.push({ id: uid(), movementId: d.id, name: name.trim(), bodyweight: false }); await save(); rerender();
  },
  async 'var-del'(d) {
    const v = vari(d.id);
    if (varsOf(v.movementId).length < 2) return alert('O exercício precisa de pelo menos uma variação.');
    if (S.sets.some(x => x.variationId === d.id)) return alert('Essa variação tem séries registradas. Renomeie em vez de excluir.');
    if (S.plans.some(p => p.items.some(i => i.variationId === d.id)) || S.sessions.some(s => !s.endedAt && s.items.some(i => i.variationId === d.id)))
      return alert('Essa variação está em uma ficha ou no treino atual.');
    S.variations = S.variations.filter(x => x.id !== d.id); await save(); rerender();
  },
  // dados
  'exp-csv': exportCSV,
  'exp-json'() { download(`treino_backup_${todayISO()}.json`, JSON.stringify({ app: 'caderno-treino', version: APP_VERSION, exportedAt: new Date().toISOString(), ...S }, null, 1), 'application/json'); },
};

// ---------- mudanças em campos ----------
// retorna true quando a tela precisa ser redesenhada
function newVariationFor(mid) {
  const name = prompt('Nome do equipamento / variação (ex.: Máquina Hammer):');
  if (!name?.trim()) return null;
  const v = { id: uid(), movementId: mid, name: name.trim(), bodyweight: false }; S.variations.push(v); return v.id;
}
const CHG = {
  'item-var'(d, val) {
    const s = sess(d.sid), it = s.items.find(i => i.id === d.id);
    if (val === '__new') { val = newVariationFor(it.movementId); if (!val) return true; }
    it.variationId = val;
    const pi = plan(s.planId)?.items.find(x => x.id === it.planItemId);
    if (pi && pi.variationId !== val && confirm(`Usar "${vari(val).name}" também na ficha daqui pra frente?`)) pi.variationId = val;
    return true;
  },
  'sess-note'(d, val) { sess(d.sid).notes = val; },
  'mi-mov'(d, val) { $('#mi-var').innerHTML = variationOptions(val); },
  'plan-name'(d, val) { if (val.trim()) plan(d.id).name = val.trim(); },
  'pi-mov'(d, val) { const it = plan(d.id).items[+d.i]; it.movementId = val; it.variationId = varsOf(val)[0]?.id; return true; },
  'pi-var'(d, val) { const it = plan(d.id).items[+d.i]; if (val === '__new') { val = newVariationFor(it.movementId); if (!val) return true; } it.variationId = val; return true; },
  'pi-target'(d, val) { plan(d.id).items[+d.i].target = val.trim(); },
  'pi-style'(d, val) { plan(d.id).items[+d.i].style = val; },
  'pi-note'(d, val) { plan(d.id).items[+d.i].note = val.trim(); },
  'mv-name'(d, val) { if (val.trim()) mov(d.id).name = val.trim(); },
  'mus'(d, val) { const m = mov(d.id), w = +val; if (w) m.muscles[d.m] = w; else delete m.muscles[d.m]; return true; },
  'var-name'(d, val) { if (val.trim()) vari(d.id).name = val.trim(); },
  'var-bw'(d, val, el) { vari(d.id).bodyweight = el.checked; },
  'set-bw'(d, val) { S.settings.bodyweight = num(val); },
  async imp(d, val, el) {
    const f = el.files[0]; if (!f) return;
    let data; try { data = JSON.parse(await f.text()); } catch { return alert('Arquivo inválido.'); }
    if (!data || !Array.isArray(data.sets) || !Array.isArray(data.movements)) return alert('Esse arquivo não é um backup deste app.');
    if (!confirm(`Substituir TODOS os dados atuais pelo backup (${data.sessions?.length || 0} treinos, ${data.sets.length} séries)?`)) { el.value = ''; return; }
    delete data.app; delete data.version; delete data.exportedAt;
    S = data; migrate(); await save(); toast('Backup restaurado'); return true;
  },
};

document.addEventListener('click', e => {
  if (e.target.id === 'modal') return closeModal();
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACT[el.dataset.act];
  if (fn) { e.preventDefault(); fn({ ...el.dataset }, el); }
});
document.addEventListener('change', async e => {
  const el = e.target.closest('[data-chg]');
  if (!el) return;
  const fn = CHG[el.dataset.chg];
  if (!fn) return;
  const redraw = await fn({ ...el.dataset }, el.value, el);
  if (el.dataset.chg !== 'mi-mov') await save();
  if (redraw) rerender();
});
document.addEventListener('input', e => {
  if (e.target.id !== 'ex-search') return;
  const q = e.target.value.toLowerCase().trim();
  document.querySelectorAll('#ex-list [data-name]').forEach(a => (a.style.display = a.dataset.name.includes(q) ? '' : 'none'));
});

// ---------- exportação ----------
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function exportCSV() {
  const dec = n => (n == null || n === '' ? '' : String(n).replace('.', ','));
  const cell = v => { const s = String(v ?? ''); return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const rows = [['data', 'ficha', 'ordem_exercicio', 'movimento', 'variacao', 'conta_peso_corporal', 'estilo', 'serie', 'bloco',
    'carga_kg', 'peso_corporal_kg', 'carga_total_kg', 'reps', 'rir', 'nota_serie', 'musculos', 'id_sessao', 'id_serie', 'hora']];
  for (const s of [...S.sessions].sort((a, b) => a.startedAt - b.startedAt)) {
    const count = {};
    for (const x of setsOfSession(s.id)) {
      const m = mov(x.movementId), v = vari(x.variationId);
      count[x.itemId] = (count[x.itemId] || 0) + 1;
      const ord = s.items.findIndex(i => i.id === x.itemId) + 1;
      const mus = Object.entries(m?.muscles || {}).map(([k, w]) => `${k}:${w}`).join('|');
      const hora = new Date(x.ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      x.blocks.forEach((b, bi) => rows.push([s.date, plan(s.planId)?.name || 'Livre', ord || '', m?.name, v?.name, x.bw != null ? 1 : 0,
        x.style, count[x.itemId], bi + 1, dec(b.kg), dec(x.bw), dec((x.bw || 0) + (b.kg || 0)), b.reps, x.rir ?? '', x.note || '', mus, s.id, x.id, hora]));
    }
  }
  download(`treino_${todayISO()}.csv`, '﻿' + rows.map(r => r.map(cell).join(';')).join('\r\n'), 'text/csv;charset=utf-8');
}

// ---------- início ----------
let persistOK = null;
function showPersist() {
  const el = $('#persist');
  if (el && persistOK != null) el.textContent = persistOK
    ? '✅ Armazenamento persistente ativado.'
    : '⚠️ Armazenamento não persistente ainda (instale o app na tela inicial).';
}
(async () => {
  try {
    await DB.open();
    S = await DB.get('state');
    if (!S) { S = seedState(); await save(); }
    migrate();
    render();
    if (navigator.storage?.persist) {
      const ok = await navigator.storage.persist();
      persistOK = ok; showPersist();
    }
  } catch (e) {
    $('#main').innerHTML = `<div class="empty">Erro ao abrir o banco local: ${esc(e.message)}</div>`;
  }
})();
// atualiza texto de armazenamento ao entrar na aba Dados
window.addEventListener("hashchange", showPersist);

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(console.error);
}

'use strict';
/* Caderno de Treino — v0.2
   Plano PPL + Upper/Lower e cardio de 12 semanas.
   Dados: IndexedDB local, chave única "state". Nada sai do aparelho. */

const APP_VERSION = '0.2.0';
const PLAN_START_DEFAULT = '2026-11-30';

// ---------- catálogos ----------
const MUSCLES = [
  ['peitoral', 'Peitoral'], ['delt_ant', 'Deltoide anterior'], ['delt_lat', 'Deltoide lateral'],
  ['delt_post', 'Deltoide posterior'], ['triceps', 'Tríceps'], ['biceps', 'Bíceps'], ['antebraco', 'Antebraço'],
  ['dorsal', 'Dorsal (latíssimo)'], ['costas_media', 'Trapézio médio / romboides'], ['trapezio_sup', 'Trapézio superior'],
  ['lombar', 'Lombar (eretores)'], ['abdomen', 'Abdômen'], ['quadriceps', 'Quadríceps'],
  ['posterior_coxa', 'Posterior de coxa'], ['gluteo', 'Glúteo'], ['adutores', 'Adutores'], ['panturrilha', 'Panturrilha'],
];
const MUSCLE_NAME = Object.fromEntries(MUSCLES);
// grupos usados na contagem de volume (um exercício conta o maior peso entre os músculos do grupo)
const GROUPS = [
  ['Costas', ['dorsal', 'costas_media']], ['Peito', ['peitoral']], ['Deltoide anterior', ['delt_ant']],
  ['Deltoide lateral', ['delt_lat']], ['Deltoide posterior', ['delt_post']], ['Bíceps', ['biceps']],
  ['Tríceps', ['triceps']], ['Antebraço', ['antebraco']], ['Trapézio superior', ['trapezio_sup']],
  ['Lombar', ['lombar']], ['Abdômen', ['abdomen']], ['Quadríceps', ['quadriceps']],
  ['Posterior de coxa', ['posterior_coxa']], ['Glúteo', ['gluteo']], ['Adutores', ['adutores']], ['Panturrilha', ['panturrilha']],
];
const STYLES = [['convencional', 'Convencional'], ['cluster', 'Cluster'], ['drop', 'Drop-set'], ['restpause', 'Rest-pause'], ['myo', 'Myo-reps']];
const MULTI_BLOCK = new Set(['cluster', 'drop', 'restpause', 'myo']);
const ROLES = [['aquecimento', 'Aquecimento'], ['ajuste', 'Ajuste'], ['top', 'Top set'], ['backoff', 'Backoff'], ['work', 'Workset']];
const ROLE_SHORT = { aquecimento: 'aq', ajuste: 'aj', top: 'T', backoff: 'B', work: '' };
const VALID_ROLES = new Set(['top', 'backoff', 'work']);
const KINDS = [['work', 'Workset'], ['tb', 'Top set + backoff']];
const WEEKDAYS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];

// Movimentos: [nome, músculos {id: peso}, variações] — "*" = conta peso corporal
const SEED = [
  ['Supino reto', { peitoral: 1, delt_ant: .5, triceps: .5 }, ['Barra livre', 'Halteres', 'Máquina', 'Smith']],
  ['Supino inclinado', { peitoral: 1, delt_ant: .5, triceps: .5 }, ['Barra livre', 'Halteres', 'Máquina', 'Smith']],
  ['Crucifixo', { peitoral: 1 }, ['Peck deck', 'Halteres', 'Crossover (cabo)']],
  ['Dip / Cross (peito baixo)', { peitoral: 1, triceps: .5 }, ['Crossover (mãos para baixo)', 'Dip na máquina']],
  ['Paralelas', { peitoral: 1, triceps: 1, delt_ant: .5 }, ['*Livre']],
  ['Desenvolvimento', { delt_ant: 1, delt_lat: .5, triceps: .5 }, ['Halteres', 'Barra', 'Máquina', 'Smith']],
  ['Elevação lateral', { delt_lat: 1 }, ['Halteres', 'Cabo', 'Máquina']],
  ['Crucifixo inverso', { delt_post: 1, costas_media: .5 }, ['Peck deck inverso', 'Halteres', 'Cabo']],
  ['Puxada', { dorsal: 1, costas_media: .5, biceps: .5 }, ['Polia alta (barra)', 'Triângulo', 'Máquina articulada']],
  ['Pulldown braço estendido', { dorsal: 1 }, ['Corda', 'Barra']],
  ['Barra fixa', { dorsal: 1, costas_media: .5, biceps: .5 }, ['*Pronada', '*Supinada', '*Neutra']],
  ['Remada', { dorsal: 1, costas_media: 1, biceps: .5, delt_post: .5 }, ['T-bar (cavalinho)', 'Remada alta (máquina)', 'Baixa no cabo', 'Curvada (barra)', 'Máquina', 'Unilateral halter']],
  ['Encolhimento', { trapezio_sup: 1 }, ['Halteres', 'Barra', 'Máquina']],
  ['Rosca direta', { biceps: 1, antebraco: .5 }, ['Inclinada (halteres)', 'Halteres', 'Barra W', 'Barra reta', 'Cabo']],
  ['Rosca martelo', { biceps: 1, antebraco: .5 }, ['Halteres', 'Corda no cabo']],
  ['Tríceps na polia', { triceps: 1 }, ['Corda', 'Barra reta', 'Barra V']],
  ['Tríceps acima da cabeça', { triceps: 1 }, ['Cabo overhead', 'Testa (barra W)', 'Francês (halter)']],
  ['Agachamento', { quadriceps: 1, gluteo: .5, adutores: .5 }, ['Hack', 'Smith', 'Barra livre', 'Pêndulo']],
  ['Leg press', { quadriceps: 1, gluteo: .5, adutores: .5 }, ['45°', 'Horizontal']],
  ['Cadeira extensora', { quadriceps: 1 }, ['Máquina']],
  ['Afundo / Búlgaro', { quadriceps: 1, gluteo: 1, adutores: .5 }, ['Búlgaro (halteres)', 'Passada', 'Smith']],
  ['Stiff / RDL', { posterior_coxa: 1, gluteo: 1, lombar: .5 }, ['Barra', 'Halteres']],
  ['Levantamento terra', { gluteo: 1, posterior_coxa: 1, lombar: 1, quadriceps: .5, costas_media: .5, trapezio_sup: .5, antebraco: .5 }, ['Convencional', 'Sumô', 'Trap bar']],
  ['Flexão de joelho', { posterior_coxa: 1 }, ['Cadeira flexora (sentado)', 'Mesa flexora (deitado)', 'Em pé']],
  ['Elevação pélvica', { gluteo: 1, posterior_coxa: .5 }, ['Máquina', 'Barra', 'Smith']],
  ['Cadeira abdutora', { gluteo: 1 }, ['Máquina']],
  ['Cadeira adutora', { adutores: 1 }, ['Máquina']],
  ['Panturrilha', { panturrilha: 1 }, ['Em pé (máquina)', 'Sentado', 'No leg press']],
  ['Abdominal', { abdomen: 1 }, ['Máquina', 'Crunch na polia', '*Elevação de pernas', '*Solo']],
];

// Fichas da planilha: [movimento, variação, tipo, séries, reps, RIR, pausa, nota, bi-set com o próximo]
const TB = ['tb', '1 top + 1 backoff', '4–6 / 8–10', '1'];
const PLAN_SEED = [
  ['Seg - Pull', 1, false, [
    ['Remada', 'T-bar (cavalinho)', ...TB, '2–3 min', ''],
    ['Puxada', 'Polia alta (barra)', 'work', '2', '8–10', '1–2', '2 min', 'pegada pronada'],
    ['Remada', 'Baixa no cabo', 'work', '2', '8–10', '1–2', '2 min', 'triângulo ou manoplas'],
    ['Pulldown braço estendido', 'Corda', 'work', '2', '10–12', '1 (última: 0)', '90 s', ''],
    ['Rosca direta', 'Inclinada (halteres)', 'work', '3', '8–12', '1 (última: 0)', '90 s', 'ou rosca direta'],
  ]],
  ['Ter - Push', 2, false, [
    ['Supino inclinado', 'Máquina', ...TB, '2–3 min', ''],
    ['Crucifixo', 'Peck deck', 'work', '2', '10–12', '1–2', '90 s', 'fly na máquina'],
    ['Dip / Cross (peito baixo)', 'Crossover (mãos para baixo)', 'work', '2', '10–12', '1 (última: 0)', '90 s', 'ou dip na máquina'],
    ['Elevação lateral', 'Halteres', 'work', '3', '10–12', '1 (última: 0)', '60–90 s', ''],
    ['Tríceps na polia', 'Corda', 'work', '3', '10–12', '1 (última: 0)', '60–90 s', ''],
    ['Abdominal', 'Máquina', 'work', '2–3', '10–15', '1–2', '60 s', ''],
  ]],
  ['Qua - Legs', 3, true, [
    ['Agachamento', 'Hack', 'tb', '1 top + 1 backoff', '4–6 / 8–10', '1', '3 min', 'hack, Smith ou livre'],
    ['Flexão de joelho', 'Cadeira flexora (sentado)', 'work', '3', '10–12', '1 (última: 0)', '90 s', ''],
    ['Elevação pélvica', 'Máquina', 'work', '2', '8–10', '1–2', '2 min', ''],
    ['Cadeira extensora', 'Máquina', 'work', '2', '10–12', '1 (última: 0)', '90 s', ''],
    ['Cadeira adutora', 'Máquina', 'work', '2', '10–12', '1–2', '60 s', 'ou abdutora'],
    ['Panturrilha', 'Em pé (máquina)', 'work', '3', '10–12', '1 (última: 0)', '60 s', ''],
  ]],
  ['Sex - Upper', 5, false, [
    ['Supino reto', 'Máquina', 'tb', '1 top + 2 backoff', '4–6 / 8–10', '1', '2–3 min', 'press de peito: máquina ou halter'],
    ['Remada', 'T-bar (cavalinho)', 'work', '2', '8–10', '1–2', '2 min', 'ou remada alta'],
    ['Puxada', 'Triângulo', 'work', '2', '8–10', '1–2', '2 min', 'ou pulldown'],
    ['Elevação lateral', 'Halteres', 'work', '3', '10–12', '1 (última: 0)', '60–90 s', ''],
    ['Rosca direta', 'Halteres', 'work', '2', '10–12', '1', 'sem pausa', '', true],
    ['Tríceps acima da cabeça', 'Cabo overhead', 'work', '2', '10–12', '1', '90 s', ''],
  ]],
  ['Sáb - Lower', 6, false, [
    ['Leg press', '45°', ...TB, '2–3 min', ''],
    ['Stiff / RDL', 'Barra', 'work', '2', '8–10', '2', '2 min', ''],
    ['Flexão de joelho', 'Mesa flexora (deitado)', 'work', '3', '10–12', '1 (última: 0)', '90 s', ''],
    ['Cadeira extensora', 'Máquina', 'work', '2', '10–12', '1 (última: 0)', '90 s', ''],
    ['Cadeira abdutora', 'Máquina', 'work', '2', '10–12', '1–2', '60 s', 'ou adutora'],
    ['Panturrilha', 'Em pé (máquina)', 'work', '3', '10–12', '1 (última: 0)', '60 s', ''],
  ]],
];

// ---------- cardio ----------
const CARDIO_LOCAIS = ['Academia', 'Trabalho', 'Casa/rua'];
const CARDIO_MODS = ['Bike', 'Esteira inclinada', 'Caminhada', 'Escada', 'Elíptico', 'Outro'];
const CARDIO_TIPOS = [['leve', 'Leve (Z2)'], ['moderado', 'Moderado'], ['intervalos', 'Intervalos'], ['teste', 'Teste 10 min']];
const CARDIO_META = [90, 100, 110, 100, 110, 120, 130, 140, 150, 150, 150, 150];
const CARDIO_TEST_WEEKS = [1, 4, 8, 12];
const CARDIO_DAYS = {
  1: ['Bike ou esteira inclinada, leve (Z2), ~10 min', '1 caminhada leve'],
  2: ['Bike ou esteira inclinada, leve (Z2), ~10 min', '1 caminhada leve'],
  3: ['Opcional: 5–10 min de caminhada bem leve para soltar', '1 caminhada leve'],
  4: ['Descanso', '2 a 3 blocos: caminhada rápida (moderado) ou escada leve'],
  5: ['Bike ou esteira inclinada, leve (Z2). Nada forte: sábado é Lower', '1 caminhada leve'],
  6: ['Opcional: 5–10 min de caminhada bem leve', '—'],
  0: ['Descanso', '1 a 2 blocos de caminhada (casa ou rua)'],
};
const CARDIO_PHASES = [
  [1, 4, 'Base', 'Tudo leve (Z2). Na academia, 10 min na mesma máquina e no mesmo nível. Meta: ~90–110 min por semana somando academia e trabalho.'],
  [5, 8, 'Construção', 'Segunda vira intervalos na bike. Resto continua leve. Suba o total semanal ~10% por semana até ~130–150 min.'],
  [9, 12, 'Consolidação', 'Intervalos: 6–8x (30 s forte / 60 s leve) ou 4x (1 min forte / 1 min leve). Mantenha ~150 min por semana.'],
];

// ---------- regras do plano (da planilha) ----------
const RULES = [
  ['Estrutura do 1º exercício', '1–2 aquecimentos (15–20 reps leves) + 2–3 séries de ajuste (3–6 reps subindo carga) + top set + backoff.'],
  ['Top set', '4–6 reps a 1 RIR, a série mais pesada do exercício.'],
  ['Backoff', '20–25% menos carga que o top set, 8–10 reps a 1 RIR.'],
  ['Demais exercícios', '1 série de ajuste e depois os worksets; isoladores em 10–12 reps.'],
  ['Falha (0 RIR)', 'Só na última série de isoladores. Nunca tente repetição que não sobe.'],
  ['Semanas 1–3', 'Teste de RIR: nenhuma repetição falhada. Depois 1 RIR em metade das séries e compare o diário.'],
  ['Progressão', 'Bateu o topo da faixa no RIR alvo em todas as séries? Suba a carga (2,5–5%) na próxima sessão.'],
  ['Se travar', 'Troque por cluster ou myo-reps; precisa de volume, +1 backoff em vez de novo exercício.'],
  ['Só contam', 'Worksets (top set, backoff e séries a 0–2 RIR). Aquecimento e ajuste não contam.'],
  ['Meta de volume', '8–12 séries válidas por grupo muscular por semana, em 2 sessões.'],
];
const CARDIO_RULES = [
  ['Leve (Z2) — esforço 3–4/10', 'Respiração acelerada, mas fala frases completas. Base do plano; pode ser todo dia.'],
  ['Moderado — esforço 6/10', 'Fala só frases curtas. Caminhada rápida no trabalho e subida de escada.'],
  ['Forte (intervalos) — esforço 8–9/10', 'Não dá para falar. No máximo 1x por semana, só a partir da semana 5.'],
  ['Teste de 10 min', 'Semanas 1, 4, 8 e 12. Mesma bike e mesmo nível, 10 min em Z2, sempre no início de um treino de superiores. Anote distância (ou kcal/watts) e FC média.'],
  ['Marcador no agachamento', 'Toda quarta: de 1 a 10, o quanto o fôlego limitou o top set do hack/agachamento. O objetivo é esse número cair.'],
  ['Recuperação', 'Cardio da academia sempre depois da musculação. Nada forte na véspera dos treinos de perna. Se o top set cair 2 sessões seguidas, corte os intervalos daquela semana.'],
];

// ---------- utilidades ----------
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
const num = v => { if (v === '' || v == null) return null; const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const fmtKg = n => n == null ? '' : String(Math.round(n * 100) / 100).replace('.', ',');
const fmt1 = n => n == null ? '—' : String(Math.round(n * 10) / 10).replace('.', ',');
const round05 = n => Math.round(n * 2) / 2;
const todayISO = () => new Date().toLocaleDateString('sv');
const DAY = 86400000;
const isoToUTC = iso => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));
const utcToISO = t => new Date(t).toISOString().slice(0, 10);
const weekday = iso => new Date(isoToUTC(iso)).getUTCDay();
const fmtDate = iso => new Date(iso + 'T12:00').toLocaleDateString('pt-BR', { weekday: 'short', day: '2-digit', month: '2-digit' });
const fmtDM = iso => iso.slice(8, 10) + '/' + iso.slice(5, 7);
const byName = (a, b) => a.name.localeCompare(b.name, 'pt-BR');
const styleName = k => (STYLES.find(s => s[0] === k) || [k, k])[1];
const roleName = k => (ROLES.find(s => s[0] === k) || [k, k])[1];
const opt = (val, label, sel) => `<option value="${esc(val)}"${sel ? ' selected' : ''}>${esc(label)}</option>`;
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
// "8–12" → 12 ; "4–6 / 8–10" → [6, 10]
const rangeMax = s => { const n = String(s || '').match(/\d+/g); return n ? +n[n.length - 1] : null; };
const seriesCount = s => { s = String(s || ''); const n = s.match(/\d+/g); if (!n) return 0; return s.includes('+') ? n.reduce((a, b) => a + +b, 0) : +n[0]; };
const parseRest = s => { s = String(s || ''); if (/sem pausa/i.test(s)) return 0; const m = s.match(/(\d+)(?:\s*[–-]\s*\d+)?\s*(min|s)/i); return m ? +m[1] * (m[2].toLowerCase() === 'min' ? 60 : 1) : 0; };
const isValid = x => VALID_ROLES.has(x.role || 'work') && (x.rir == null || x.rir <= 2);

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
function emptyState() {
  return { schema: 0, settings: { bodyweight: null, planStart: PLAN_START_DEFAULT }, movements: [], variations: [], plans: [], sessions: [], sets: [], cardio: [] };
}
function findMov(name) { return S.movements.find(m => norm(m.name) === norm(name)); }
function findVar(mid, name) { return S.variations.find(v => v.movementId === mid && norm(v.name) === norm(name)); }
// adiciona o que falta do catálogo, sem mexer no que já existe
function ensureCatalog() {
  for (const [name, muscles, vars] of SEED) {
    let m = findMov(name);
    if (!m) { m = { id: uid(), name, muscles: { ...muscles } }; S.movements.push(m); }
    for (const v of vars) {
      const bw = v.startsWith('*'), vn = bw ? v.slice(1) : v;
      if (!findVar(m.id, vn)) S.variations.push({ id: uid(), movementId: m.id, name: vn, bodyweight: bw });
    }
  }
}
function ensurePlans() {
  for (const [name, wd, breath, items] of PLAN_SEED) {
    if (S.plans.some(p => norm(p.name) === norm(name))) continue;
    S.plans.push({ id: uid(), name, weekday: wd, breath, items: items.map(([mn, vn, kind, series, reps, rir, rest, note, biset]) => {
      const m = findMov(mn), v = m && findVar(m.id, vn);
      return { id: uid(), movementId: m.id, variationId: (v || varsOf(m.id)[0]).id, kind, series, reps, rir, rest, style: 'convencional', note, biset: !!biset };
    }) });
  }
}
function migrate() {
  S.settings ||= {};
  S.settings.planStart ||= PLAN_START_DEFAULT;
  for (const k of ['movements', 'variations', 'plans', 'sessions', 'sets', 'cardio']) S[k] ||= [];
  if ((S.schema || 0) < 2) {
    // v0.1 → v0.2
    const remada = findMov('Remada'), cav = remada && findVar(remada.id, 'Cavalinho');
    if (cav && !findVar(remada.id, 'T-bar (cavalinho)')) cav.name = 'T-bar (cavalinho)';
    ensureCatalog();
    const fixItem = it => {
      it.kind ||= 'work'; it.series ??= ''; it.reps ??= it.target || ''; it.rir ??= ''; it.rest ??= '';
      it.style ||= 'convencional'; it.note ??= ''; it.biset ??= false;
    };
    S.plans.forEach(p => { p.weekday ??= ''; p.breath ??= false; p.items.forEach(fixItem); });
    S.sessions.forEach(s => s.items.forEach(fixItem));
    S.sets.forEach(x => {
      if (x.style === 'aquecimento') { x.style = 'convencional'; x.role = 'aquecimento'; }
      x.role ||= 'work';
    });
    ensurePlans();
    S.schema = 2;
  }
}

// ---------- consultas ----------
const mov = id => S.movements.find(m => m.id === id);
const vari = id => S.variations.find(v => v.id === id);
const varsOf = mid => S.variations.filter(v => v.movementId === mid);
const sess = id => S.sessions.find(s => s.id === id);
const plan = id => S.plans.find(p => p.id === id);
const activeSession = () => S.sessions.find(s => !s.endedAt);
const setsOfSession = sid => S.sets.filter(x => x.sessionId === sid).sort((a, b) => a.ts - b.ts);
const planStart = () => S.settings.planStart || PLAN_START_DEFAULT;
const weekOf = iso => Math.floor((isoToUTC(iso) - isoToUTC(planStart())) / (7 * DAY)) + 1;
const weekRange = n => { const a = isoToUTC(planStart()) + (n - 1) * 7 * DAY; return [utcToISO(a), utcToISO(a + 6 * DAY)]; };

function blockText(b, bwVar) {
  const load = bwVar ? (b.kg ? 'PC+' + fmtKg(b.kg) : 'PC') : fmtKg(b.kg);
  return `${load}×${b.reps ?? '?'}`;
}
function setText(x, withRole) {
  const t = x.blocks.map(b => blockText(b, x.bw != null)).join(' + ');
  const r = withRole && ROLE_SHORT[x.role];
  return r ? `${r} ${t}` : t;
}
function lastSetFor(variationId, role) {
  let best = null;
  for (const x of S.sets) if (x.variationId === variationId && (!role || x.role === role) && (!best || x.ts > best.ts)) best = x;
  return best;
}
// séries válidas da sessão anterior mais recente nesta variação (antes de "beforeTs")
function previousOn(variationId, excludeSid, beforeTs) {
  const prev = S.sets.filter(x => x.variationId === variationId && x.sessionId !== excludeSid && x.ts < beforeTs && isValid(x));
  if (!prev.length) return null;
  const lastSid = prev.reduce((a, b) => (b.ts > a.ts ? b : a)).sessionId;
  return { date: sess(lastSid)?.date, sets: prev.filter(x => x.sessionId === lastSid).sort((a, b) => a.ts - b.ts) };
}
// regra da planilha: bateu o topo da faixa em todas as séries → subir 2,5–5%
function progressHint(it, prev) {
  if (!prev) return '';
  const up = kg => `⬆ Bateu o topo da faixa: suba 2,5–5% (${fmtKg(round05(kg * 1.025))}–${fmtKg(round05(kg * 1.05))} kg)`;
  const single = x => x.blocks.length === 1;
  if (it.kind === 'tb') {
    const top = prev.sets.find(x => x.role === 'top' && single(x));
    const max = rangeMax(String(it.reps).split('/')[0]);
    return top && max && top.blocks[0].reps >= max ? up(top.blocks[0].kg) : '';
  }
  const ws = prev.sets.filter(x => x.role === 'work' && single(x));
  const max = rangeMax(it.reps);
  if (!ws.length || !max || ws.length < prev.sets.length) return '';
  return ws.every(x => x.blocks[0].reps >= max) ? up(Math.min(...ws.map(x => x.blocks[0].kg))) : '';
}
function itemMeta(it) {
  const parts = [];
  if (it.kind === 'tb') parts.push('Top set + backoff');
  if (it.series) parts.push(it.kind === 'tb' ? it.series : `${it.series} séries`);
  if (it.reps) parts.push(`${it.reps} reps`);
  if (it.rir !== '' && it.rir != null) parts.push(`RIR ${it.rir}`);
  if (it.rest) parts.push(`⏱ ${it.rest}`);
  if (it.style && it.style !== 'convencional') parts.push(styleName(it.style));
  return parts.join(' · ');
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
const kindOptions = sel => KINDS.map(([k, n]) => opt(k, n, k === sel)).join('');

// volume semanal por grupo
function groupWeights(m) {
  return GROUPS.map(([g, ms]) => [g, Math.max(0, ...ms.map(k => m?.muscles?.[k] || 0))]).filter(x => x[1] > 0);
}
function weekVolume(n) {
  const res = Object.fromEntries(GROUPS.map(([g]) => [g, { direct: 0, indirect: 0, planned: 0 }]));
  for (const x of S.sets) {
    const s = sess(x.sessionId);
    if (!s || weekOf(s.date) !== n || !isValid(x)) continue;
    for (const [g, w] of groupWeights(mov(x.movementId))) { if (w >= 1) res[g].direct += 1; else res[g].indirect += w; }
  }
  for (const p of S.plans) if (p.weekday !== '' && p.weekday != null)
    for (const it of p.items) for (const [g, w] of groupWeights(mov(it.movementId))) if (w >= 1) res[g].planned += seriesCount(it.series);
  return res;
}
function cardioWeek(n) {
  const e = S.cardio.filter(c => weekOf(c.date) === n);
  const sum = f => e.reduce((a, c) => a + (f(c) || 0), 0);
  const avg = a => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : null);
  const tests = e.filter(c => c.tipo === 'teste');
  return {
    total: sum(c => c.min), gym: sum(c => (c.local === 'Academia' ? c.min : 0)), work: sum(c => (c.local === 'Trabalho' ? c.min : 0)),
    other: sum(c => (c.local === 'Casa/rua' ? c.min : 0)), count: e.filter(c => c.min > 0).length,
    effort: avg(e.filter(c => c.esforco != null).map(c => c.esforco)),
    testDist: avg(tests.filter(c => c.dist != null).map(c => c.dist)), testFC: avg(tests.filter(c => c.fc != null).map(c => c.fc)),
    breath: avg(S.sessions.filter(s => s.breath != null && weekOf(s.date) === n).map(s => s.breath)),
    meta: CARDIO_META[n - 1] ?? 150,
  };
}
function cardioToday(iso) {
  const wd = weekday(iso), wk = weekOf(iso);
  let [gym, work] = CARDIO_DAYS[wd];
  if (wd === 1 && wk >= 9) gym = 'Intervalos na bike: 6–8x (30 s forte / 60 s leve) ou 4x (1 min forte / 1 min leve)';
  else if (wd === 1 && wk >= 5) gym = 'Intervalos na bike: 3 min leve + 5x (30 s forte / 60 s leve) + 1 min leve = 10 min';
  const phase = CARDIO_PHASES.find(([a, b]) => wk >= a && wk <= b);
  return { wk, gym, work, phase, test: CARDIO_TEST_WEEKS.includes(wk) };
}

// ---------- roteamento ----------
const TAB_OF = { sessao: 'historico', fichas: 'mais', ficha: 'mais', exercicios: 'mais', exercicio: 'mais', dados: 'mais', regras: 'mais' };
function render() {
  const [page = 'treino', id] = location.hash.replace(/^#\/?/, '').split('/');
  const tab = TAB_OF[page] || page;
  document.querySelectorAll('#nav a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  const views = { treino: viewTreino, sessao: viewSession, historico: viewHistorico, cardio: viewCardio, semana: viewSemana, mais: viewMais,
    fichas: viewFichas, ficha: viewFicha, exercicios: viewExercicios, exercicio: viewExercicio, dados: viewDados, regras: viewRegras };
  const html = (views[page] || viewTreino)(id);
  const y = window.scrollY;
  $('#main').innerHTML = html;
  window.scrollTo(0, render.keepScroll ? y : 0);
  render.keepScroll = false;
  showPersist();
}
function rerender() { render.keepScroll = true; render(); }
window.addEventListener('hashchange', render);

// ---------- telas: treino ----------
function weekBadge(iso) {
  const wk = weekOf(iso);
  return wk >= 1 ? `<span class="tag">Semana ${wk}</span>` : `<span class="tag">Plano começa ${fmtDM(planStart())}</span>`;
}
function cardioCard(iso, compact) {
  const c = cardioToday(iso);
  if (c.wk < 1) return '';
  return `<div class="card">
    <div class="row between"><h3>Cardio de hoje</h3>${compact ? '<a class="btn small" href="#/cardio">Registrar</a>' : ''}</div>
    <div class="meta">🏋️ Academia (após a musculação): ${esc(c.gym)}</div>
    <div class="meta">🚶 Intervalos do trabalho: ${esc(c.work)}</div>
    ${c.test ? '<div class="meta" style="color:var(--warn)">📏 Semana de teste de 10 min: no início de um treino de superiores.</div>' : ''}
    ${!compact && c.phase ? `<div class="meta">Fase ${esc(c.phase[2])} (sem. ${c.phase[0]}–${c.phase[1]}): ${esc(c.phase[3])}</div>` : ''}
  </div>`;
}
function viewTreino() {
  const a = activeSession();
  if (a) return viewSession(a.id);
  const today = todayISO(), wd = weekday(today);
  const done = S.sessions.filter(s => s.endedAt).sort((a, b) => b.startedAt - a.startedAt);
  const last = done[0];
  let nextId = S.plans.find(p => p.weekday === wd)?.id;
  if (!nextId) {
    const i = last ? S.plans.findIndex(p => p.id === last.planId) : -1;
    nextId = S.plans.length ? S.plans[(i + 1) % S.plans.length].id : null;
  }
  const rotation = [...S.plans].sort((a, b) => ((a.weekday === '' ? 9 : (a.weekday + 6) % 7) - (b.weekday === '' ? 9 : (b.weekday + 6) % 7)));
  return `<div class="row between"><h1>Treino</h1>${weekBadge(today)}</div>
    ${last ? `<p class="muted">Último: ${esc(plan(last.planId)?.name || 'Treino livre')} · ${fmtDate(last.date)}</p>` : ''}
    ${rotation.length ? rotation.map(p => `
      <button class="full plan-btn ${p.id === nextId ? 'primary' : ''}" data-act="start" data-id="${p.id}">
        <span>${p.id === nextId && p.weekday === wd ? 'Hoje: ' : ''}${esc(p.name)}</span><small>${p.items.length} exercícios</small>
      </button>`).join('')
      : `<div class="card empty">Você ainda não tem ficha.<br><br><a class="btn" href="#/fichas">Criar uma ficha</a></div>`}
    <button class="full ghost" data-act="start">Treino livre (sem ficha)</button>
    <div style="height:12px"></div>
    ${cardioCard(today, true)}`;
}

function viewSession(id) {
  const s = sess(id);
  if (!s) return `<div class="empty">Treino não encontrado.</div>`;
  const active = !s.endedAt;
  const sets = setsOfSession(s.id);
  const p = plan(s.planId);
  const wk = weekOf(s.date);
  const items = s.items.map((it, idx) => {
    const m = mov(it.movementId);
    const mine = sets.filter(x => x.itemId === it.id);
    const prev = previousOn(it.variationId, s.id, mine[0]?.ts ?? (active ? Infinity : s.startedAt + 1));
    const hint = progressHint(it, prev);
    const planned = seriesCount(it.series), valid = mine.filter(isValid).length;
    const prevBiset = idx > 0 && s.items[idx - 1].biset;
    return `<div class="card ex${it.biset ? ' biset-a' : ''}${prevBiset ? ' biset-b' : ''}">
      <div class="row between"><h3 class="grow">${idx + 1}. ${esc(m?.name || '?')}</h3>
        ${planned ? `<span class="tag ${valid >= planned ? 'ok' : ''}">${valid}/${planned}</span>` : ''}
        <button class="icon" data-act="item-menu" data-sid="${s.id}" data-id="${it.id}" aria-label="Opções">⋯</button></div>
      ${it.biset ? '<div class="meta biset-label">Bi-set com o próximo ↓ (sem pausa entre eles)</div>' : ''}
      <select class="var" data-chg="item-var" data-sid="${s.id}" data-id="${it.id}">${variationOptions(it.movementId, it.variationId, true)}</select>
      ${itemMeta(it) ? `<div class="meta">${esc(itemMeta(it))}</div>` : ''}
      ${it.note ? `<div class="meta">📝 ${esc(it.note)}</div>` : ''}
      ${prev ? `<div class="meta">Anterior (${fmtDate(prev.date)}): ${prev.sets.map(x => esc(setText(x, true))).join(' · ')}</div>` : ''}
      ${hint ? `<div class="meta up">${esc(hint)}</div>` : ''}
      <div class="sets">${mine.map((x, i) => `
        <button class="set${isValid(x) ? '' : ' dim'}" data-act="edit-set" data-sid="${s.id}" data-id="${x.id}">
          <span class="n">${i + 1}</span><span class="v">${esc(setText(x))}</span>
          <span class="tags">${x.role !== 'work' ? `<span class="tag role-${x.role}">${roleName(x.role)}</span>` : ''}
          ${x.style !== 'convencional' ? `<span class="tag">${styleName(x.style)}</span>` : ''}
          ${x.variationId !== it.variationId ? `<span class="tag">${esc(vari(x.variationId)?.name)}</span>` : ''}
          ${x.rir != null ? `<span class="tag">RIR ${x.rir}</span>` : ''}${x.note ? '<span class="tag">📝</span>' : ''}</span>
        </button>`).join('')}</div>
      <button class="full primary" data-act="add-set" data-sid="${s.id}" data-id="${it.id}">+ Série</button>
    </div>`;
  }).join('');
  return `<div class="row between"><h1 class="grow">${esc(p?.name || 'Treino livre')}</h1>
      ${active ? '' : '<a class="btn small" href="#/historico">← Voltar</a>'}</div>
    <div class="sess-head">
      <span class="tag">${fmtDate(s.date)}</span>${weekBadge(s.date)}
      ${active ? '<span class="tag" style="color:var(--accent)">● em andamento</span>' : ''}
      <button class="small" data-act="edit-bw" data-sid="${s.id}">Peso corporal: ${s.bodyweight ? fmtKg(s.bodyweight) + ' kg' : 'definir'}</button>
      <button class="small" data-act="edit-date" data-sid="${s.id}">Data</button>
    </div>
    ${wk >= 1 && wk <= 3 ? '<div class="hint">Semanas 1–3: teste de RIR. Nenhuma repetição falhada.</div>' : ''}
    ${items || '<div class="card empty">Nenhum exercício. Adicione abaixo.</div>'}
    <button class="full ghost" data-act="add-item" data-sid="${s.id}">+ Adicionar exercício</button>
    ${p?.breath || s.breath != null ? `<div class="card" style="margin-top:10px"><h3>Fôlego no top set do agachamento</h3>
      <p class="muted">De 1 a 10, o quanto o fôlego limitou o top set do hack/agachamento.</p>
      <div class="chips">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button class="chip ${s.breath === n ? 'on' : ''}" data-act="breath" data-sid="${s.id}" data-v="${n}">${n}</button>`).join('')}</div></div>` : ''}
    <label class="field"><span>Observações do treino</span>
      <textarea data-chg="sess-note" data-sid="${s.id}" placeholder="Sono, energia, dor, academia…">${esc(s.notes)}</textarea></label>
    ${active ? cardioCard(s.date, true) : ''}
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
    const n = S.sets.filter(x => x.sessionId === s.id && isValid(x)).length;
    const mins = s.endedAt ? Math.round((s.endedAt - s.startedAt) / 60000) : null;
    const wk = weekOf(s.date);
    return `<a class="list-item" href="#/sessao/${s.id}"><div class="grow">
        <div>${esc(plan(s.planId)?.name || 'Treino livre')}</div>
        <div class="muted">${fmtDate(s.date)}${wk >= 1 ? ` · sem. ${wk}` : ''} · ${n} séries válidas${mins != null && mins < 600 ? ` · ${mins} min` : ''}${!s.endedAt ? ' · em andamento' : ''}</div>
      </div><span class="muted">›</span></a>`;
  }).join('');
}

// ---------- telas: cardio ----------
function viewCardio() {
  const today = todayISO(), wk = Math.max(1, weekOf(today));
  const cw = cardioWeek(wk);
  const recent = [...S.cardio].sort((a, b) => (b.date + b.ts).localeCompare(a.date + a.ts)).slice(0, 30);
  const tipoName = k => (CARDIO_TIPOS.find(t => t[0] === k) || [k, k])[1];
  const pct = Math.min(100, (cw.total / cw.meta) * 100);
  const lastWeek = Math.min(12, Math.max(1, weekOf(today)));
  return `<div class="row between"><h1>Cardio</h1>${weekBadge(today)}</div>
    ${cardioCard(today, false)}
    <div class="row" style="gap:8px;margin-bottom:10px">
      <button class="grow" data-act="cardio-new" data-local="Academia" data-mod="Bike" data-min="10">+ Academia 10 min</button>
      <button class="grow" data-act="cardio-new" data-local="Trabalho" data-mod="Caminhada" data-min="10">+ Caminhada trabalho</button>
    </div>
    <button class="full primary" data-act="cardio-new">+ Registrar cardio</button>
    <div class="card" style="margin-top:12px">
      <div class="row between"><h3>Semana ${wk}</h3><span class="muted">${cw.total} / ${cw.meta} min</span></div>
      <div class="bar" style="margin:8px 0"><i style="width:${pct}%"></i></div>
      <div class="muted">Academia ${cw.gym} · Trabalho ${cw.work} · Casa/rua ${cw.other} min · ${cw.count} sessões · esforço médio ${fmt1(cw.effort)}</div>
    </div>
    <div class="card"><h3>Semanas do plano</h3>
      <table class="tbl"><tr><th>Sem</th><th>Meta</th><th>Total</th><th>Teste dist.</th><th>FC</th><th>Fôlego</th></tr>
      ${Array.from({ length: lastWeek }, (_, i) => i + 1).map(n => { const c = cardioWeek(n);
        return `<tr><td>${n}</td><td>${c.meta}</td><td class="${c.total >= c.meta ? 'ok' : ''}">${c.total}</td><td>${fmt1(c.testDist)}</td><td>${fmt1(c.testFC)}</td><td>${fmt1(c.breath)}</td></tr>`; }).join('')}
      </table></div>
    <h2 style="margin:16px 0 8px">Registros</h2>
    ${recent.map(c => `<button class="list-item full" data-act="cardio-edit" data-id="${c.id}"><div class="grow" style="text-align:left">
        <div>${esc(c.mod)} · ${c.min ?? '?'} min · ${esc(tipoName(c.tipo))}</div>
        <div class="muted">${fmtDate(c.date)} · ${esc(c.local)}${c.esforco != null ? ` · esforço ${c.esforco}` : ''}${c.dist != null ? ` · ${fmtKg(c.dist)} km/passos` : ''}${c.fc != null ? ` · FC ${c.fc}` : ''}</div>
      </div><span class="muted">›</span></button>`).join('') || '<div class="card empty">Nenhum cardio registrado.</div>'}`;
}

function openCardioModal(id, preset = {}) {
  const c = id ? S.cardio.find(x => x.id === id) : null;
  M = { kind: 'cardio', id, data: c ? { ...c } : {
    date: todayISO(), local: preset.local || 'Academia', mod: preset.mod || 'Bike',
    tipo: weekday(todayISO()) === 1 && weekOf(todayISO()) >= 5 && preset.local === 'Academia' ? 'intervalos' : 'leve',
    min: preset.min ? +preset.min : null, esforco: null, dist: null, fc: null, obs: '' } };
  renderCardioModal();
}
function readCardioModal() {
  const d = M.data;
  d.date = $('#cm-date').value || d.date; d.min = num($('#cm-min').value); d.dist = num($('#cm-dist').value);
  d.fc = num($('#cm-fc').value); d.obs = $('#cm-obs').value;
}
function renderCardioModal() {
  const d = M.data;
  const chips = (field, list) => `<div class="chips">${list.map(([k, n]) => `<button class="chip ${d[field] === k ? 'on' : ''}" data-act="cm-set" data-f="${field}" data-v="${esc(k)}">${esc(n)}</button>`).join('')}</div>`;
  openModal(`<h2>${M.id ? 'Editar cardio' : 'Registrar cardio'}</h2>
    <label class="field"><span>Data</span><input type="date" id="cm-date" value="${d.date}"></label>
    <div class="field"><span>Local</span>${chips('local', CARDIO_LOCAIS.map(x => [x, x]))}</div>
    <div class="field"><span>Modalidade</span>${chips('mod', CARDIO_MODS.map(x => [x, x]))}</div>
    <div class="field"><span>Tipo</span>${chips('tipo', CARDIO_TIPOS)}</div>
    <div class="row">
      <label class="field grow"><span>Duração (min)</span><input id="cm-min" inputmode="numeric" value="${d.min ?? ''}"></label>
      <label class="field grow"><span>Distância (km) / passos</span><input id="cm-dist" inputmode="decimal" value="${fmtKg(d.dist)}"></label>
      <label class="field grow"><span>FC média</span><input id="cm-fc" inputmode="numeric" value="${d.fc ?? ''}"></label>
    </div>
    <div class="field"><span>Esforço (1–10)</span><div class="chips">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(n => `<button class="chip ${d.esforco === n ? 'on' : ''}" data-act="cm-set" data-f="esforco" data-v="${n}">${n}</button>`).join('')}</div></div>
    <input id="cm-obs" placeholder="Observações (opcional)" value="${esc(d.obs)}">
    <div class="actions">${M.id ? '<button class="danger" data-act="cm-del">Excluir</button>' : ''}
      <button data-act="close">Cancelar</button><button class="primary" data-act="cm-save">Salvar</button></div>`);
}

// ---------- telas: semana ----------
function viewSemana(n) {
  const cur = Math.max(1, weekOf(todayISO()));
  const wk = n ? +n : cur;
  const [a, b] = weekRange(wk);
  const vol = weekVolume(wk);
  const rows = GROUPS.map(([g]) => [g, vol[g]]).filter(([, v]) => v.planned || v.direct || v.indirect);
  const nSess = S.sessions.filter(s => weekOf(s.date) === wk).length;
  const nPlans = S.plans.filter(p => p.weekday !== '' && p.weekday != null).length;
  const cw = cardioWeek(wk);
  const bar = v => {
    const max = Math.max(14, v.direct + v.indirect, v.planned);
    const p = x => (x / max * 100).toFixed(1) + '%';
    return `<div class="bar"><span class="band" style="left:${p(8)};width:${p(4)}"></span>
      <i style="width:${p(v.direct)}"></i><u style="left:${p(v.direct)};width:${p(v.indirect)}"></u>
      ${v.planned ? `<b style="left:${p(v.planned)}"></b>` : ''}</div>`;
  };
  return `<div class="row between"><h1>Semana ${wk}</h1>
      <div class="row"><a class="btn small" href="#/semana/${wk - 1}">‹</a><a class="btn small" href="#/semana/${wk + 1}">›</a></div></div>
    <p class="muted">${fmtDM(a)} a ${fmtDM(b)} · ${nSess}/${nPlans} treinos · cardio ${cw.total}/${cw.meta} min</p>
    <div class="card">
      <h3>Séries válidas por grupo</h3>
      <p class="muted">Conta top set, backoff e worksets a 0–2 RIR. Barra cheia = diretas, clara = indiretas (fracionadas). Faixa verde = meta 8–12; traço = planejado nas fichas.</p>
      ${rows.map(([g, v]) => `<div class="vol">
        <div class="row between"><span>${g}</span><span class="muted">${v.direct}${v.indirect ? ` + ${fmt1(v.indirect)}` : ''}${v.planned ? ` / ${v.planned}` : ''}</span></div>
        ${bar(v)}</div>`).join('') || '<p class="muted">Sem dados.</p>'}
    </div>`;
}

// ---------- telas: mais ----------
function viewMais() {
  const link = (h, t, d) => `<a class="list-item" href="${h}"><div class="grow"><div>${t}</div><div class="muted">${d}</div></div><span class="muted">›</span></a>`;
  return `<h1>Mais</h1>
    ${link('#/fichas', '📋 Fichas', 'Editar treinos, metas, pausas e bi-sets')}
    ${link('#/regras', '📖 Regras do plano', 'Top set, backoff, progressão, RIR e cardio')}
    ${link('#/exercicios', '💪 Exercícios', 'Equipamentos e músculos recrutados')}
    ${link('#/dados', '⚙️ Dados', 'Peso corporal, início do plano, exportar e backup')}`;
}
function viewRegras() {
  const block = list => list.map(([t, d]) => `<div class="rule"><b>${esc(t)}</b><div>${esc(d)}</div></div>`).join('');
  return `<div class="row between"><h1 class="grow">Regras do plano</h1><a class="btn small" href="#/mais">← Mais</a></div>
    <div class="card">${block(RULES)}</div>
    <h2 style="margin:16px 0 8px">Cardio</h2>
    <div class="card">${block(CARDIO_RULES)}</div>
    <div class="card">${CARDIO_PHASES.map(([a, b, n, d]) => `<div class="rule"><b>${n} (sem. ${a}–${b})</b><div>${esc(d)}</div></div>`).join('')}</div>`;
}

function viewFichas() {
  const sorted = [...S.plans].sort((a, b) => ((a.weekday === '' ? 9 : (a.weekday + 6) % 7) - (b.weekday === '' ? 9 : (b.weekday + 6) % 7)));
  return `<div class="row between"><h1 class="grow">Fichas</h1><a class="btn small" href="#/mais">← Mais</a></div>
    ${sorted.map(p => `<a class="list-item" href="#/ficha/${p.id}"><div class="grow"><div>${esc(p.name)}${p.weekday !== '' && p.weekday != null ? ` <span class="tag">${WEEKDAYS[p.weekday]}</span>` : ''}</div>
      <div class="muted">${p.items.map(i => esc(mov(i.movementId)?.name)).join(', ') || 'vazia'}</div></div><span class="muted">›</span></a>`).join('')
      || '<div class="card empty">Monte sua ficha.</div>'}
    <button class="full primary" data-act="plan-new">+ Nova ficha</button>`;
}

function viewFicha(id) {
  const p = plan(id);
  if (!p) return `<div class="empty">Ficha não encontrada.</div>`;
  const f = (i, key, label, ph) => `<label class="field grow"><span>${label}</span><input data-chg="pi-f" data-k="${key}" data-id="${p.id}" data-i="${i}" value="${esc(p.items[i][key])}" placeholder="${ph}"></label>`;
  return `<div class="row between"><h1 class="grow">Editar ficha</h1><a class="btn small" href="#/fichas">← Fichas</a></div>
    <label class="field"><span>Nome</span><input data-chg="plan-name" data-id="${p.id}" value="${esc(p.name)}"></label>
    <div class="row">
      <label class="field grow"><span>Dia da semana</span><select data-chg="plan-wd" data-id="${p.id}">${opt('', '— sem dia fixo', p.weekday === '' || p.weekday == null)}${WEEKDAYS.map((d, i) => opt(i, d, p.weekday === i)).join('')}</select></label>
      <label class="row grow" style="gap:8px;margin-top:18px"><input type="checkbox" class="chk" data-chg="plan-breath" data-id="${p.id}"${p.breath ? ' checked' : ''}><span class="muted">Marcador de fôlego</span></label>
    </div>
    ${p.items.map((it, i) => `<div class="card">
      <div class="row between"><strong class="grow">${i + 1}. ${esc(mov(it.movementId)?.name)}</strong>
        <button class="icon" data-act="pi-move" data-id="${p.id}" data-i="${i}" data-d="-1">↑</button>
        <button class="icon" data-act="pi-move" data-id="${p.id}" data-i="${i}" data-d="1">↓</button>
        <button class="icon" data-act="pi-del" data-id="${p.id}" data-i="${i}">🗑</button></div>
      <label class="field"><span>Exercício</span><select data-chg="pi-mov" data-id="${p.id}" data-i="${i}">${movementOptions(it.movementId)}</select></label>
      <label class="field"><span>Equipamento / variação</span><select data-chg="pi-var" data-id="${p.id}" data-i="${i}">${variationOptions(it.movementId, it.variationId, true)}</select></label>
      <div class="row">
        <label class="field grow"><span>Tipo</span><select data-chg="pi-f" data-k="kind" data-id="${p.id}" data-i="${i}">${kindOptions(it.kind)}</select></label>
        ${f(i, 'series', 'Séries válidas', it.kind === 'tb' ? '1 top + 1 backoff' : '3')}
      </div>
      <div class="row">${f(i, 'reps', 'Reps', it.kind === 'tb' ? '4–6 / 8–10' : '10–12')}${f(i, 'rir', 'RIR alvo', '1')}</div>
      <div class="row">${f(i, 'rest', 'Pausa', '90 s')}
        <label class="field grow"><span>Estilo</span><select data-chg="pi-f" data-k="style" data-id="${p.id}" data-i="${i}">${styleOptions(it.style)}</select></label></div>
      ${f(i, 'note', 'Nota', 'ex.: banco na posição 4')}
      <label class="row" style="gap:8px"><input type="checkbox" class="chk" data-chg="pi-biset" data-id="${p.id}" data-i="${i}"${it.biset ? ' checked' : ''}><span class="muted">Bi-set com o próximo exercício</span></label>
    </div>`).join('')}
    <button class="full ghost" data-act="add-item" data-pid="${p.id}">+ Adicionar exercício</button>
    <button class="full danger" style="margin-top:20px" data-act="plan-del" data-id="${p.id}">Excluir ficha</button>`;
}

function viewExercicios() {
  return `<div class="row between"><h1 class="grow">Exercícios</h1><a class="btn small" href="#/mais">← Mais</a></div>
    <input type="search" id="ex-search" placeholder="Buscar…" style="margin-bottom:10px">
    <div id="ex-list">${[...S.movements].sort(byName).map(m => `
      <a class="list-item" href="#/exercicio/${m.id}" data-name="${esc(norm(m.name))}"><div class="grow">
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
        <label class="row" style="margin-top:8px;gap:10px"><input type="checkbox" class="chk" data-chg="var-bw" data-id="${v.id}"${v.bodyweight ? ' checked' : ''}>
        <span>Conta peso corporal (carga = peso corporal + extra)</span></label></div>`).join('')}
    <button class="full ghost" data-act="var-add" data-id="${m.id}">+ Variação / equipamento</button>
    <h2 style="margin-top:18px">Músculos recrutados</h2>
    <p class="muted">Peso na contagem de volume: 1 = principal (série direta), 0,5 = secundário (indireta).</p>
    <div class="card">${MUSCLES.map(([k, n]) => {
      const w = m.muscles[k] || 0;
      return `<div class="mus${w ? ' on' : ''}"><span>${n}</span>
        <select data-chg="mus" data-id="${m.id}" data-m="${k}">${weights.map(x => opt(x, x ? fmtKg(x) : '—', x === w)).join('')}</select></div>`;
    }).join('')}</div>
    <button class="full danger" style="margin-top:20px" data-act="mv-del" data-id="${m.id}">Excluir exercício</button>`;
}

function viewDados() {
  const nSets = S.sets.length, nBlocks = S.sets.reduce((a, x) => a + x.blocks.length, 0);
  return `<div class="row between"><h1 class="grow">Dados</h1><a class="btn small" href="#/mais">← Mais</a></div>
    <div class="card">
      <label class="field"><span>Peso corporal atual (kg), usado em novos treinos</span>
        <input inputmode="decimal" data-chg="set-bw" value="${fmtKg(S.settings.bodyweight)}" placeholder="ex.: 80"></label>
      <label class="field"><span>Início do plano (semana 1 começa nesta data)</span>
        <input type="date" data-chg="set-start" value="${planStart()}"></label>
    </div>
    <div class="card stack">
      <h2>Exportar</h2>
      <p class="muted">${S.sessions.length} treinos · ${nSets} séries · ${nBlocks} blocos · ${S.cardio.length} cardios</p>
      <button class="full primary" data-act="exp-csv">Musculação em CSV</button>
      <button class="full" data-act="exp-cardio">Cardio em CSV</button>
      <button class="full" data-act="exp-json">Backup completo (JSON)</button>
      <p class="muted">CSV com separador “;” e vírgula decimal. No pandas:<br><code>pd.read_csv(f, sep=';', decimal=',')</code></p>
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
const NEXT_ROLE = { aquecimento: 'aquecimento', ajuste: null, top: 'backoff', backoff: 'backoff', work: 'work' };
function todayTop(sessionId, itemId) {
  return setsOfSession(sessionId).filter(x => x.itemId === itemId && x.role === 'top').pop();
}
function prefillFor(role) {
  // carga/reps sugeridas para uma nova série deste papel
  const today = setsOfSession(M.sessionId).filter(x => x.itemId === M.itemId && x.variationId === M.variationId);
  const sameToday = today.filter(x => x.role === role).pop();
  if (sameToday) return sameToday.blocks.map(b => ({ ...b }));
  if (role === 'backoff') {
    const top = todayTop(M.sessionId, M.itemId);
    if (top) return [{ kg: round05(top.blocks[0].kg * 0.775), reps: lastSetFor(M.variationId, 'backoff')?.blocks[0].reps ?? null }];
  }
  const ref = lastSetFor(M.variationId, role) || (VALID_ROLES.has(role) ? lastSetFor(M.variationId, 'work') : null);
  let blocks = (ref?.blocks || [{ kg: null, reps: null }]).map(b => ({ ...b }));
  if (!MULTI_BLOCK.has(M.style)) blocks = blocks.slice(0, 1);
  return blocks;
}
function openSetModal(sessionId, itemId, setId) {
  const s = sess(sessionId);
  const existing = setId ? S.sets.find(x => x.id === setId) : null;
  const item = s.items.find(i => i.id === (existing?.itemId || itemId));
  const variationId = existing?.variationId || item.variationId;
  const today = setsOfSession(sessionId).filter(x => x.itemId === item.id);
  const lastToday = today[today.length - 1];
  let role = existing?.role;
  if (!role) {
    if (lastToday) role = NEXT_ROLE[lastToday.role] || (item.kind === 'tb' ? 'ajuste' : 'work');
    else role = item.kind === 'tb' ? 'aquecimento' : (item.series ? 'ajuste' : 'work');
  }
  M = { kind: 'set', sessionId, itemId: item.id, setId, variationId, movementId: existing?.movementId || item.movementId,
    style: existing?.style || lastToday?.style || item.style || 'convencional', role,
    blocks: [], rir: existing?.rir ?? null, note: existing?.note || '' };
  M.blocks = existing ? existing.blocks.map(b => ({ ...b })) : prefillFor(role);
  renderSetModal();
}
function readSetModal() {
  document.querySelectorAll('#modal input.kg').forEach(i => (M.blocks[+i.dataset.i].kg = num(i.value)));
  document.querySelectorAll('#modal input.reps').forEach(i => (M.blocks[+i.dataset.i].reps = num(i.value)));
  const n = $('#modal input.note'); if (n) M.note = n.value;
}
function renderSetModal(focusLast) {
  const v = vari(M.variationId), m = mov(M.movementId), s = sess(M.sessionId);
  const item = s.items.find(i => i.id === M.itemId);
  const bw = v?.bodyweight;
  const multi = M.blocks.length > 1;
  const top = todayTop(M.sessionId, M.itemId);
  const [topReps, boReps] = String(item?.reps || '').split('/').map(x => x.trim());
  const roleHints = {
    aquecimento: 'Aquecimento: 15–20 reps leves. Não conta como série válida.',
    ajuste: 'Ajuste: 3–6 reps subindo carga. Não conta como série válida.',
    top: `Top set: ${item?.kind === 'tb' && topReps ? topReps : '4–6'} reps a 1 RIR, a série mais pesada do exercício.`,
    backoff: `Backoff: 20–25% menos que o top, ${item?.kind === 'tb' && boReps ? boReps : '8–10'} reps a 1 RIR.` +
      (top ? ` Top de hoje ${fmtKg(top.blocks[0].kg)} kg → ${fmtKg(round05(top.blocks[0].kg * .75))}–${fmtKg(round05(top.blocks[0].kg * .8))} kg.` : ''),
    work: '',
  };
  const styleHints = {
    cluster: 'Cluster: anote cada mini-bloco com sua carga e reps.',
    drop: 'Drop-set: um bloco por queda de carga.',
    restpause: 'Rest-pause: um bloco por mini-série após a pausa.',
    myo: 'Myo-reps: primeiro bloco = série de ativação, depois as mini-séries.',
  };
  const hint = [roleHints[M.role], styleHints[M.style]].filter(Boolean).join(' ');
  openModal(`
    <h2>${esc(m?.name)}</h2><div class="muted">${esc(v?.name || '')}${item && itemMeta(item) ? ' · ' + esc(itemMeta(item)) : ''}</div>
    <div class="chips">${ROLES.map(([k, n]) => `<button class="chip ${M.role === k ? 'on' : ''}" data-act="m-role" data-v="${k}">${n}</button>`).join('')}</div>
    <div class="chips sm">${STYLES.map(([k, n]) => `<button class="chip ${M.style === k ? 'on2' : ''}" data-act="m-style" data-v="${k}">${n}</button>`).join('')}</div>
    ${hint ? `<div class="hint">${esc(hint)}</div>` : ''}
    ${bw ? `<div class="hint">Peso corporal: <b>${s.bodyweight ? fmtKg(s.bodyweight) + ' kg' : 'não definido'}</b>. Informe só a carga extra (vazio = sem carga).</div>` : ''}
    ${M.blocks.map((b, i) => `<div class="brow">
      <span class="bl">${multi ? i + 1 : ''}</span>
      <label><input class="kg" data-i="${i}" inputmode="decimal" autocomplete="off" value="${fmtKg(b.kg)}" placeholder="${bw ? 'extra' : '0'}"><span>kg</span></label>
      <label><input class="reps" data-i="${i}" inputmode="numeric" autocomplete="off" value="${b.reps ?? ''}" placeholder="0"><span>reps</span></label>
      ${multi ? `<button class="x" data-act="m-delblock" data-i="${i}">×</button>` : '<span></span>'}
    </div>`).join('')}
    <button class="full ghost" data-act="m-addblock">+ Bloco</button>
    <div class="field"><span class="muted" style="font-size:13px">RIR (repetições na reserva)${item?.rir ? ` · alvo ${esc(item.rir)}` : ''}</span>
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
    style: M.style, role: M.role, blocks: blocks.map(b => ({ kg: b.kg ?? 0, reps: b.reps })), rir: M.rir, note: M.note.trim(),
    bw: v.bodyweight ? s.bodyweight : null };
  if (existing) Object.assign(existing, data);
  else S.sets.push({ id: uid(), ts: Date.now(), ...data });
  const item = s.items.find(i => i.id === M.itemId);
  await save(); closeModal(); rerender(); toast(existing ? 'Série atualizada' : 'Série salva');
  if (!existing && data.role !== 'aquecimento' && !s.endedAt) startRest(data.role === 'ajuste' ? 60 : parseRest(item?.rest));
}

// --- descanso ---
let rest = null; // {end, buzzed}
function startRest(sec) { if (!sec) return; rest = { end: Date.now() + sec * 1000 }; tickRest(); }
function tickRest() {
  const el = $('#rest');
  if (!rest) { el.hidden = true; return; }
  const left = Math.ceil((rest.end - Date.now()) / 1000);
  el.hidden = false;
  if (left <= 0) {
    el.classList.add('done');
    $('#rest-t').textContent = 'Bora! ✓';
    if (!rest.buzzed) { rest.buzzed = true; navigator.vibrate?.([400, 150, 400]); setTimeout(() => { if (rest?.buzzed) { rest = null; el.classList.remove('done'); tickRest(); } }, 8000); }
  } else {
    el.classList.remove('done');
    $('#rest-t').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  }
}
setInterval(tickRest, 500);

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
      <label class="field grow"><span>Tipo</span><select id="mi-kind">${kindOptions('work')}</select></label>
      <label class="field grow"><span>Séries</span><input id="mi-series" placeholder="3"></label></div>
      <div class="row">
      <label class="field grow"><span>Reps</span><input id="mi-reps" placeholder="10–12"></label>
      <label class="field grow"><span>RIR</span><input id="mi-rir" placeholder="1"></label>
      <label class="field grow"><span>Pausa</span><input id="mi-rest" placeholder="90 s"></label></div>` : ''}
    <p class="muted">Não achou? Cadastre em Mais → Exercícios.</p>
    <div class="actions"><button data-act="close">Cancelar</button><button class="primary" data-act="mi-save">${ctx.mode === 'swap' ? 'Trocar' : 'Adicionar'}</button></div>`);
}
async function saveItemModal() {
  const movementId = $('#mi-mov').value, variationId = $('#mi-var').value;
  if (!movementId || !variationId) return;
  const val = id => $(id)?.value.trim() || '';
  const base = { movementId, variationId, kind: $('#mi-kind')?.value || 'work', series: val('#mi-series'), reps: val('#mi-reps'),
    rir: val('#mi-rir'), rest: val('#mi-rest'), style: 'convencional', note: '', biset: false };
  if (M.mode === 'plan') plan(M.planId).items.push({ id: uid(), ...base });
  else if (M.mode === 'session') sess(M.sessionId).items.push({ id: uid(), ...base, planItemId: null });
  else if (M.mode === 'swap') {
    const s = sess(M.sessionId), idx = s.items.findIndex(i => i.id === M.itemId), it = s.items[idx];
    if (S.sets.some(x => x.itemId === it.id)) // já tem séries: mantém o antigo e insere o novo logo abaixo
      s.items.splice(idx + 1, 0, { ...it, id: uid(), movementId, variationId, planItemId: null, biset: false });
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
    ${it.rest ? `<button data-act="im-rest">⏱ Iniciar descanso (${esc(it.rest)})</button>` : ''}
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
      bodyweight: S.settings.bodyweight, notes: '', breath: null,
      items: (p?.items || []).map(it => ({ ...it, id: uid(), planItemId: it.id })) });
    await save(); location.hash = '#/treino'; render();
  },
  async finish(d) {
    if (!confirm('Finalizar o treino?')) return;
    sess(d.sid).endedAt = Date.now(); rest = null; await save(); toast('Treino salvo 💪'); location.hash = '#/sessao/' + d.sid;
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
  async breath(d) { const s = sess(d.sid); s.breath = s.breath === +d.v ? null : +d.v; await save(); rerender(); },
  'add-set': d => openSetModal(d.sid, d.id),
  'edit-set': d => openSetModal(d.sid, null, d.id),
  'add-item': d => openItemModal(d.pid ? { mode: 'plan', planId: d.pid } : { mode: 'session', sessionId: d.sid }),
  'item-menu': d => openItemMenu(d.sid, d.id),
  'mi-save': saveItemModal,
  'im-swap': () => { const { sid, itemId } = M; openItemModal({ mode: 'swap', sessionId: sid, itemId }); },
  'im-rest'() { const it = sess(M.sid).items.find(x => x.id === M.itemId); closeModal(); startRest(parseRest(it.rest)); },
  async 'im-move'(d) {
    const s = sess(M.sid), i = s.items.findIndex(x => x.id === M.itemId), j = i + +d.d;
    if (j >= 0 && j < s.items.length) [s.items[i], s.items[j]] = [s.items[j], s.items[i]];
    await save(); closeModal(); rerender();
  },
  async 'im-toplan'() {
    const s = sess(M.sid), it = s.items.find(x => x.id === M.itemId), p = plan(s.planId);
    const { id, planItemId, ...rest } = it;
    const pi = { ...rest, id: uid() };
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
  // descanso
  'rest-add'() { if (rest) { rest.end = Math.max(rest.end, Date.now()) + 30000; rest.buzzed = false; tickRest(); } },
  'rest-stop'() { rest = null; tickRest(); },
  // modal de série
  'm-role'(d) {
    readSetModal(); const changed = M.role !== d.v; M.role = d.v;
    if (changed && !M.setId) M.blocks = prefillFor(M.role);
    renderSetModal();
  },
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
  // cardio
  'cardio-new': d => openCardioModal(null, d),
  'cardio-edit': d => openCardioModal(d.id),
  'cm-set'(d) { readCardioModal(); const n = d.f === 'esforco' ? +d.v : d.v; M.data[d.f] = M.data[d.f] === n && d.f === 'esforco' ? null : n; renderCardioModal(); },
  async 'cm-save'() {
    readCardioModal();
    if (!M.data.min) return alert('Informe a duração em minutos.');
    if (M.id) Object.assign(S.cardio.find(x => x.id === M.id), M.data);
    else S.cardio.push({ id: uid(), ts: Date.now(), ...M.data });
    await save(); closeModal(); rerender(); toast('Cardio salvo');
  },
  async 'cm-del'() {
    if (!confirm('Excluir este registro de cardio?')) return;
    S.cardio = S.cardio.filter(x => x.id !== M.id); await save(); closeModal(); rerender();
  },
  // fichas
  async 'plan-new'() {
    const name = prompt('Nome da ficha (ex.: A — Peito e tríceps):'); if (!name?.trim()) return;
    const p = { id: uid(), name: name.trim(), weekday: '', breath: false, items: [] }; S.plans.push(p);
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
  'exp-cardio': exportCardioCSV,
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
  'plan-wd'(d, val) { plan(d.id).weekday = val === '' ? '' : +val; },
  'plan-breath'(d, val, el) { plan(d.id).breath = el.checked; },
  'pi-mov'(d, val) { const it = plan(d.id).items[+d.i]; it.movementId = val; it.variationId = varsOf(val)[0]?.id; return true; },
  'pi-var'(d, val) { const it = plan(d.id).items[+d.i]; if (val === '__new') { val = newVariationFor(it.movementId); if (!val) return true; } it.variationId = val; return true; },
  'pi-f'(d, val) { plan(d.id).items[+d.i][d.k] = val.trim(); return d.k === 'kind'; },
  'pi-biset'(d, val, el) { plan(d.id).items[+d.i].biset = el.checked; },
  'mv-name'(d, val) { if (val.trim()) mov(d.id).name = val.trim(); },
  'mus'(d, val) { const m = mov(d.id), w = +val; if (w) m.muscles[d.m] = w; else delete m.muscles[d.m]; return true; },
  'var-name'(d, val) { if (val.trim()) vari(d.id).name = val.trim(); },
  'var-bw'(d, val, el) { vari(d.id).bodyweight = el.checked; },
  'set-bw'(d, val) { S.settings.bodyweight = num(val); },
  'set-start'(d, val) { if (/^\d{4}-\d{2}-\d{2}$/.test(val)) S.settings.planStart = val; },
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
  const q = norm(e.target.value);
  document.querySelectorAll('#ex-list [data-name]').forEach(a => (a.style.display = a.dataset.name.includes(q) ? '' : 'none'));
});

// ---------- exportação ----------
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
const dec = n => (n == null || n === '' ? '' : String(n).replace('.', ','));
const cell = v => { const s = String(v ?? ''); return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const toCSV = rows => '﻿' + rows.map(r => r.map(cell).join(';')).join('\r\n');
function exportCSV() {
  const rows = [['data', 'semana_plano', 'ficha', 'ordem_exercicio', 'movimento', 'variacao', 'conta_peso_corporal', 'tipo_serie', 'valida', 'estilo', 'serie', 'bloco',
    'carga_kg', 'peso_corporal_kg', 'carga_total_kg', 'reps', 'rir', 'nota_serie', 'musculos', 'id_sessao', 'id_serie', 'hora']];
  for (const s of [...S.sessions].sort((a, b) => a.startedAt - b.startedAt)) {
    const count = {};
    for (const x of setsOfSession(s.id)) {
      const m = mov(x.movementId), v = vari(x.variationId);
      count[x.itemId] = (count[x.itemId] || 0) + 1;
      const ord = s.items.findIndex(i => i.id === x.itemId) + 1;
      const mus = Object.entries(m?.muscles || {}).map(([k, w]) => `${k}:${w}`).join('|');
      const hora = new Date(x.ts).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      x.blocks.forEach((b, bi) => rows.push([s.date, weekOf(s.date), plan(s.planId)?.name || 'Livre', ord || '', m?.name, v?.name, x.bw != null ? 1 : 0,
        x.role, isValid(x) ? 1 : 0, x.style, count[x.itemId], bi + 1, dec(b.kg), dec(x.bw), dec((x.bw || 0) + (b.kg || 0)), b.reps, x.rir ?? '', x.note || '', mus, s.id, x.id, hora]));
    }
  }
  download(`treino_${todayISO()}.csv`, toCSV(rows), 'text/csv;charset=utf-8');
}
function exportCardioCSV() {
  const rows = [['data', 'semana_plano', 'local', 'modalidade', 'tipo', 'duracao_min', 'esforco', 'distancia_ou_passos', 'fc_media', 'observacoes']];
  for (const c of [...S.cardio].sort((a, b) => (a.date + a.ts).localeCompare(b.date + b.ts)))
    rows.push([c.date, weekOf(c.date), c.local, c.mod, c.tipo, c.min, c.esforco ?? '', dec(c.dist), c.fc ?? '', c.obs || '']);
  rows.push([]);
  rows.push(['semana', 'meta_min', 'total_min', 'academia_min', 'trabalho_min', 'sessoes', 'esforco_medio', 'teste_distancia', 'teste_fc', 'folego_agachamento']);
  const last = Math.max(1, ...S.cardio.map(c => weekOf(c.date)), ...S.sessions.map(s => weekOf(s.date)));
  for (let n = 1; n <= last; n++) { const c = cardioWeek(n);
    rows.push([n, c.meta, c.total, c.gym, c.work, c.count, dec(c.effort?.toFixed(1)), dec(c.testDist?.toFixed(2)), dec(c.testFC?.toFixed(0)), dec(c.breath?.toFixed(1))]); }
  download(`cardio_${todayISO()}.csv`, toCSV(rows), 'text/csv;charset=utf-8');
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
    const fresh = !S;
    if (fresh) S = emptyState();
    const before = S.schema;
    migrate();
    if (fresh || before !== S.schema) await save();
    render();
    if (navigator.storage?.persist) { persistOK = await navigator.storage.persist(); showPersist(); }
  } catch (e) {
    $('#main').innerHTML = `<div class="empty">Erro ao abrir o banco local: ${esc(e.message)}</div>`;
  }
})();

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('sw.js').catch(console.error);
}

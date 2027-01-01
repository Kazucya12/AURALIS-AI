// Vercel Edge Function: proxy khusus gateway Dattio.
// Env yang dipakai: QWEN_API_KEY (wajib), QWEN_BASE_URL (URL gateway), GATEWAY_MODEL (opsional, default model),
// QWEN_EXTRA_MODELS (opsional), ALLOWED_ORIGINS (opsional), RATE_LIMIT (opsional).
import { pakaiSkill } from './_skills.js';
export const config = { runtime: 'edge' };

const GW_URL = (process.env.QWEN_BASE_URL || 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1')
  .trim().replace(/\/+$/, '').replace(/\/chat\/completions$/, '') + '/chat/completions';

const EXTRA = (process.env.QWEN_EXTRA_MODELS || '').split(',').map(s => s.trim()).filter(Boolean);
const DEFAULT_GW_MODEL = (process.env.GATEWAY_MODEL || '').trim() || 'glm-5.3';

// Nama di dropdown -> model Dattio
const MAP = {
  'qwen-plus': 'glm-5.3', 'qwen-max': 'deepseek-v4-pro', 'qwen-turbo': 'glm-5.3-flash', 'qwen-vl-plus': 'deepseek-v4-flash-vision-exp',
  'deepseek-chat': 'deepseek-v4-flash', 'deepseek-reasoner': 'deepseek-v4-pro',
};
// Pengganti (hanya untuk pilihan Auto) bila model sedang nonaktif
const FALLBACK = {
  'deepseek-v4-pro': ['deepseek-v4.1-flash'], 'deepseek-v4-flash': ['deepseek-v4-flash-0731', 'deepseek-v4.1-flash'],
};
// Model aktif di katalog Dattio
const IDS = ['glm-5.3', 'deepseek-v4-flash', 'deepseek-v4-flash-0731', 'deepseek-v4-mod', 'deepseek-v4-pro', 'glm-5.2', 'glm-5.2-mod', 'glm-5.3-mod', 'glm-5.3-uncensored', 'kimi-k2.7-code', 'kimi-k2.7-code-highspeed', 'deepseek-v4-flash-vision-exp', 'deepseek-v4.1-flash', 'deepseek-v4.1-flash-1017', 'deepseek-v4.1-flash-1017-mod', 'deepseek-v4.1-flash-1214', 'deepseek-v4.1-flash-mod', 'glm-5.3-flash', 'glm-5.3-flash-mod', 'kimi-k2.8', 'mimo-v2.5-pro', 'mimo-v2.6-flash', 'mimo-v2.6-pro'];
const GW_IDS = new Set([...IDS, ...EXTRA]);

// Daftar model asli dari gateway (di-cache 10 menit), supaya model baru (mis. GPT Argon) langsung bisa dipakai tanpa ubah kode
let MC = { t: 0, ids: [] };
async function gwModels(gwKey) {
  if (Date.now() - MC.t < 6e5 && MC.ids.length) return MC.ids;
  try {
    const r = await fetch(GW_URL.replace(/\/chat\/completions$/, '') + '/models', { headers: { authorization: 'Bearer ' + gwKey } });
    const j = await r.json();
    const ids = (j.data || j.models || []).map(x => (typeof x === 'string' ? x : x && x.id)).filter(x => typeof x === 'string' && x.length < 80);
    if (ids.length) MC = { t: Date.now(), ids };
  } catch {}
  return MC.ids;
}
// Jangan pernah mengirim nama model yang tidak terdaftar: sebagian gateway memberi penalti.
async function pickModel(m, gwKey) {
  const p = await pickRaw(m, gwKey), ms = await gwModels(gwKey);
  return ms.length && !ms.includes(p.id) ? { id: 'glm-5.3', dyn: false } : p;
}
async function pickRaw(m, gwKey) {
  if (GW_IDS.has(m)) return { id: m, dyn: false };      // ID Dattio langsung
  if (MAP[m]) return { id: MAP[m], dyn: false };
  if (typeof m === 'string' && m && (await gwModels(gwKey)).includes(m)) return { id: m, dyn: true }; // model baru dari gateway
  const ms = await gwModels(gwKey);                      // "auto" / tidak dikenal -> default (yang ada di gateway)
  return { id: ms.length && !ms.includes(DEFAULT_GW_MODEL) ? (ms.includes('glm-5.3') ? 'glm-5.3' : DEFAULT_GW_MODEL) : DEFAULT_GW_MODEL, dyn: false };
}


// --- Pro: verifikasi token lisensi (PRO_SECRET). Bila PRO_SECRET kosong, sistem Pro nonaktif dan semua fitur terbuka. ---
const PRO_SECRET = (process.env.PRO_SECRET || '').trim();
const _enc = new TextEncoder();
const _unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function licInfo(req) {
  if (!PRO_SECRET) return null;
  const t = req.headers.get('x-license') || '';
  const [body, sig] = t.split('.');
  if (!body || !sig) return null;
  try {
    const k = await crypto.subtle.importKey('raw', _enc.encode(PRO_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
    if (!(await crypto.subtle.verify('HMAC', k, _unb64u(sig), _enc.encode(body)))) return null;
    const p = JSON.parse(new TextDecoder().decode(_unb64u(body)));
    return (p.p === 'pro' || p.p === 'max') && p.e > Date.now() ? p : null;
  } catch { return null; }
}
async function isPro(req) {
  if (!PRO_SECRET) return true;
  return !!(await licInfo(req));
}
const PRO_ERR = { error: { message: 'Fitur ini khusus Pro. Buka menu Atur > Langganan untuk upgrade.', code: 'pro_required' } };

const PRO_MODELS = new Set((process.env.PRO_MODELS || '').split(',').map(s => s.trim()).filter(Boolean));

const KV_URL = (process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
const KV_TOKEN = (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
async function kvCmd(cmd) {
  const r = await fetch(KV_URL, { method: 'POST', headers: { authorization: 'Bearer ' + KV_TOKEN, 'content-type': 'application/json' }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('kv');
  return (await r.json()).result;
}

// Pipeline Upstash: satu permintaan HTTP untuk banyak perintah. incrMany memasang EXPIRE hanya untuk key yang baru dibuat.
async function kvPipe(cmds) {
  const r = await fetch(KV_URL + '/pipeline', { method: 'POST', headers: { authorization: 'Bearer ' + KV_TOKEN, 'content-type': 'application/json' }, body: JSON.stringify(cmds) });
  if (!r.ok) throw new Error('kv');
  return (await r.json()).map(x => x.result);
}
async function incrMany(items) { // items: [key, by, ttlDetik]
  const res = await kvPipe(items.map(([k, by]) => ['INCRBY', k, by]));
  const ex = []; items.forEach(([k, , ttl], i) => { if (res[i] === items[i][1] && items[i][1] > 0) ex.push(['EXPIRE', k, ttl]); });
  if (ex.length) await kvPipe(ex);
  return res;
}
// Statistik harian (Asia/Jakarta): penghitung ringan di Upstash, tersimpan 40 hari. Gagal diam-diam.
const dayKey = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
async function stat(name, by) { try { const k = 'auralis:st:' + dayKey() + ':' + name, n = await kvCmd(by ? ['INCRBY', k, by] : ['INCR', k]); if (n === (by || 1)) await kvCmd(['EXPIRE', k, 40 * 86400]); } catch {} }
// Batas token per 6 jam (perkiraan: 1 token per 4 karakter). Pro dihitung per lisensi, Gratis per akun (x-uid) + IP.
const TOK_FREE = +process.env.TOKEN_LIMIT_FREE || 30000, TOK_PRO = +process.env.TOKEN_LIMIT_PRO || 120000, TOK_MAX = +process.env.TOKEN_LIMIT_MAX || 300000, TOK_WIN = 5 * 3600, WEEK = 7 * 86400, WEEK_X = +process.env.TOKEN_WEEK_X || 10;
const estTok = s => Math.ceil(String(s || '').length / 4);
async function tokState(req, ip) {
  if (!PRO_SECRET || !KV_URL || !KV_TOKEN) return null;
  try {
    // ID akun dari browser (hash email): memisahkan kuota antar akun yang berbagi IP yang sama
    const lic = await licInfo(req), uid = (req.headers.get('x-uid') || '').replace(/[^\w-]/g, '').slice(0, 40), who = lic ? 'L' + String(lic.c || lic.e) : 'I' + ip + (uid ? ':' + uid : '');
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', _enc.encode(who)));
    const key = 'auralis:tk:' + [...h.slice(0, 12)].map(x => x.toString(16).padStart(2, '0')).join('');
    const cfg = JSON.parse((await kvCmd(['GET', 'auralis:cfg'])) || '{}');
    const limit = lic ? (lic.p === 'max' ? +cfg.tokMax || TOK_MAX : +cfg.tokPro || TOK_PRO) : +cfg.tokFree || TOK_FREE;
    const used = +(await kvCmd(['GET', key])) || 0;
    const ttl = used ? await kvCmd(['PTTL', key]) : -2;
    const wk = +(await kvCmd(['GET', key + ':w'])) || 0;
    if (wk >= limit * WEEK_X) { const w = await kvCmd(['PTTL', key + ':w']); return { key, limit, used: limit, reset: w > 0 ? w : WEEK * 1000 }; }
    return { key, limit, used, reset: ttl > 0 ? ttl : TOK_WIN * 1000 };
  } catch { return null; }
}
// n boleh negatif (koreksi setelah angka usage asli dari gateway diketahui)
async function tokAdd(st, n) {
  n = Math.round(n);
  if (!st || !n) return;
  const d = dayKey(), it = [];
  if (st.key) it.push([st.key, n, TOK_WIN]); // kuota sesi 5 jam (hanya bila sistem Pro aktif)
  const wi = it.length; if (st.key) it.push([st.key + ':w', n, WEEK]); // kuota mingguan
  it.push(['auralis:st:' + d + ':tok', n, 40 * 86400], ['auralis:st:' + d + ':tm:' + (st.model || 'unknown'), n, 40 * 86400], ['auralis:st:' + d + ':tf:' + (st.feat || 'chat'), n, 40 * 86400]);
  try {
    const res = await incrMany(it);
    if (st.key && res[0] < 0) await kvCmd(['SET', st.key, 0, 'EX', TOK_WIN]);
    if (st.key && res[wi] < 0) await kvCmd(['SET', st.key + ':w', 0, 'EX', WEEK]);
  } catch {}
}
// Hitung token: perkiraan (karakter/4) selama streaming, lalu dikoreksi dengan angka `usage` asli dari gateway di akhir stream bila ada.
function countStream(src, st, inTok) {
  const dec = new TextDecoder(); let carry = '', chars = 0, pend = 0, first = false, charged = 0, usage = 0;
  const re = /"(?:content|reasoning_content|reasoning)":"((?:[^"\\]|\\.)*)"/g;
  const num = (s, k) => { const r = new RegExp('"' + k + '":\\s*(\\d+)', 'g'); let m, v = 0; while ((m = r.exec(s))) v = +m[1]; return v; };
  const scan = s => {
    let m; re.lastIndex = 0; while ((m = re.exec(s))) chars += m[1].length;
    if (s.includes('"usage"')) { const t = num(s, 'total_tokens'), p = num(s, 'prompt_tokens'), c = num(s, 'completion_tokens'); const u = t > 0 ? t : p + c; if (u > 0) usage = u; }
  };
  const add = async n => { n = Math.round(n); if (n > 0) { charged += n; await tokAdd(st, n); } };
  return src.pipeThrough(new TransformStream({
    async transform(chunk, ctl) {
      ctl.enqueue(chunk);
      if (!first) { first = true; await add(inTok); } // token input baru dihitung setelah model benar-benar menjawab
      const t = carry + dec.decode(chunk, { stream: true }), cut = t.lastIndexOf('\n');
      const use = cut >= 0 ? t.slice(0, cut) : ''; carry = cut >= 0 ? t.slice(cut + 1) : t;
      scan(use);
      if (chars - pend > 4000) { const d = chars - pend; pend = chars; await add(d / 4); }
    },
    async flush() {
      if (carry) scan(carry);
      const est = charged + (chars - pend) / 4;
      // angka asli dipakai bila ada; dibatasi agar nilai aneh dari gateway tidak merusak kuota
      const final = usage > 0 ? Math.min(usage, Math.max(est * 4, 2000)) : est;
      const delta = Math.round(final - charged);
      await tokAdd(st, delta);
      await stat(usage > 0 ? 'uok' : 'umiss'); // seberapa sering gateway mengirim usage asli
    },
  }));
}
const RL = +process.env.RATE_LIMIT || 60;
// Pembatas laju bersama lewat Upstash (berlaku lintas instance Vercel); bila KV tidak ada/gagal, pakai memori instance.
async function rl(kind, ip, lim, win = 600) {
  if (KV_URL && KV_TOKEN) {
    try {
      const h = new Uint8Array(await crypto.subtle.digest('SHA-256', _enc.encode('rl' + ip)));
      const key = 'auralis:rl:' + kind + ':' + [...h.slice(0, 8)].map(x => x.toString(16).padStart(2, '0')).join('') + ':' + Math.floor(Date.now() / (win * 1000));
      const [n] = await incrMany([[key, 1, win * 2]]);
      return n > lim;
    } catch {}
  }
  return limited(ip, kind);
}
const hits = new Map();
let SO_OK = true; // false bila gateway menolak stream_options (usage asli)
function limited(ip, kind = 'c') {
  // kind 'u' = cek pemakaian (ringan, batas 4x lebih longgar dan terpisah dari batas chat)
  const now = Date.now(), LIM = RL * (kind === 'u' ? 4 : 1), WIN = 10 * 60e3, k = kind + ip;
  const a = (hits.get(k) || []).filter(t => now - t < WIN);
  if (a.length >= LIM) return true;
  a.push(now); hits.set(k, a);
  return false;
}

function toOpenAI(b) {
  const msgs = [];
  if (b.system) msgs.push({ role: 'system', content: typeof b.system === 'string' ? b.system : b.system.map(x => x.text || '').join('\n') });
  for (const m of b.messages || []) {
    if (typeof m.content === 'string') { msgs.push({ role: m.role, content: m.content }); continue; }
    msgs.push({
      role: m.role,
      content: (m.content || []).map(c => c.type === 'image' && c.source
        ? { type: 'image_url', image_url: { url: `data:${c.source.media_type};base64,${c.source.data}` } }
        : { type: 'text', text: c.text || '' }),
    });
  }
  return { model: b.model, messages: msgs, max_tokens: b.max_tokens, temperature: b.temperature, stream: true };
}

function toAnthropicStream(src) {
  const dec = new TextDecoder(), enc = new TextEncoder();
  let buf = '';
  const ev = (t, o) => enc.encode(`event: ${t}\ndata: ${JSON.stringify({ type: t, ...o })}\n\n`);
  return src.pipeThrough(new TransformStream({
    start(c) {
      c.enqueue(ev('message_start', { message: { role: 'assistant', content: [] } }));
      c.enqueue(ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }));
    },
    transform(chunk, c) {
      buf += dec.decode(chunk, { stream: true });
      const lines = buf.split('\n'); buf = lines.pop();
      for (const l of lines) {
        if (!l.startsWith('data:')) continue;
        const s = l.slice(5).trim();
        if (!s || s === '[DONE]') continue;
        try {
          const t = JSON.parse(s).choices?.[0]?.delta?.content;
          if (t) c.enqueue(ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: t } }));
        } catch {}
      }
    },
    flush(c) {
      c.enqueue(ev('content_block_stop', { index: 0 }));
      c.enqueue(ev('message_stop', {}));
    },
  }));
}

export default async function handler(req) {
  const origin = req.headers.get('origin') || '';
  const own = new URL(req.url).origin;
  const allow = (process.env.ALLOWED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean);
  const ok = !origin || origin === own || allow.includes(origin);
  const cors = {
    'access-control-allow-origin': ok && origin ? origin : own,
    'access-control-allow-headers': 'content-type,x-license,x-uid',
    'access-control-expose-headers': 'x-tok-used,x-tok-limit,x-tok-reset',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
    vary: 'origin',
  };
  const J = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { ...cors, 'content-type': 'application/json' } });

  const gwKey = (process.env.QWEN_API_KEY || '').trim();
  const ip = (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim();

  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (!ok) return J({ error: { message: 'Origin tidak diizinkan' } }, 403);

  if (req.method === 'GET') {
    const u = new URL(req.url);
    if (process.env.DEBUG_KEY && u.searchParams.get('debug') === process.env.DEBUG_KEY) {
      if (limited(ip)) return J({ error: 'Terlalu banyak permintaan' }, 429);
      if (!gwKey) return J({ error: 'QWEN_API_KEY kosong di server' });
      const out = { gateway_url: GW_URL, default_model: DEFAULT_GW_MODEL, extra_models: EXTRA };
      const auth = { authorization: 'Bearer ' + gwKey };
      try {
        const m = await fetch(GW_URL.replace(/\/chat\/completions$/, '') + '/models', { headers: auth });
        const t = await m.text();
        out.models_status = m.status;
        try { out.models = JSON.parse(t).data.map(x => x.id); } catch { out.models_raw = t.slice(0, 300); }
      } catch (e) { out.models_error = String(e); }
      const model = u.searchParams.get('model') || DEFAULT_GW_MODEL;
      try {
        const c = await fetch(GW_URL, {
          method: 'POST', headers: { 'content-type': 'application/json', ...auth },
          body: JSON.stringify({ model, messages: [{ role: 'user', content: 'halo' }], max_tokens: 20 }),
        });
        out.test_model = model; out.test_status = c.status; out.test_reply = (await c.text()).slice(0, 400);
      } catch (e) { out.test_error = String(e); }
      return J(out);
    }
    if (u.searchParams.get('usage') === '1') {
      if (limited(ip, 'u')) return J({ error: 'Terlalu banyak permintaan' }, 429);
      const st = await tokState(req, ip);
      return J(st ? { on: true, used: st.used, limit: st.limit, reset: st.reset } : { on: false });
    }
    if (u.searchParams.get('models') === '1') {
      return J({ models: gwKey ? await gwModels(gwKey) : [] });
    }
    // Status ketersediaan: semua penyedia aktif selama key gateway ada
    const names = ['qwen', 'anthropic', 'openai', 'gemini', 'deepseek', 'groq', 'mistral', 'xai', 'openrouter'];
    return J(Object.fromEntries(names.map(k => [k, !!gwKey])));
  }

  if (req.method !== 'POST') return J({ error: { message: 'Method tidak didukung' } }, 405);
  if (+req.headers.get('content-length') > 3e6) return J({ error: { message: 'Lampiran terlalu besar' } }, 413);
  if (await rl('c', ip, RL)) return J({ error: { message: 'Terlalu banyak permintaan. Coba lagi beberapa menit lagi.' } }, 429);
  if (!gwKey) return J({ error: { message: 'QWEN_API_KEY belum diatur di server' } }, 503);

  let d; try { d = await req.json(); } catch { return J({ error: { message: 'Body tidak valid' } }, 400); }
  const b = d && d.body;
  if (!b || !Array.isArray(b.messages)) return J({ error: { message: 'Body tidak valid' } }, 400);

  const an = d.p === 'anthropic';
  const body = an ? toOpenAI(b) : { ...b, stream: true };
  // Skill hanya untuk chat biasa, bukan panggilan latar (saran, memori, ringkasan)
  if (!d.f || d.f === 'chat') body.messages = pakaiSkill(body.messages);
  // Upaya AI: reasoning_effort hanya low/medium/high; 'high' dan token besar khusus Pro
  const wantPro = body.reasoning_effort === 'high' || +body.max_tokens > 4096;
  const proUser = true;
  if (!['low', 'medium', 'high'].includes(body.reasoning_effort) || (body.reasoning_effort === 'high' && !proUser)) delete body.reasoning_effort;
  if (body.max_tokens) body.max_tokens = Math.min(+body.max_tokens || 4096, proUser ? 8192 : 4096);
  if (SO_OK) body.stream_options = { include_usage: true };
  const pm = await pickModel(b.model, gwKey);
  if (d.strict && pm.id !== b.model && !MAP[b.model]) return J({ error: { message: 'Model ' + b.model + ' sedang tidak tersedia di gateway. Pilih model lain.' } }, 400);
  body.model = pm.id;
  // model baru dari gateway yang belum ada di daftar bawaan dianggap Pro (biaya tidak diketahui); bebaskan lewat env FREE_MODELS
  const FREE_M = (process.env.FREE_MODELS || '').split(',').map(s => s.trim()).filter(Boolean);
  const needPro = PRO_MODELS.has(body.model);
  if (needPro && !(await isPro(req))) return J({ error: { message: 'Model ini khusus Pro. Buka menu Atur > Langganan untuk upgrade.', code: 'pro_required' } }, 402);

  const tk = await tokState(req, ip);
  if (tk && tk.used >= tk.limit) {
    const mnt = Math.ceil(tk.reset / 60000);
    return J({ error: { message: 'Batas ' + tk.limit.toLocaleString('id-ID') + ' token tercapai. Reset dalam ' + Math.floor(mnt / 60) + ' jam ' + (mnt % 60) + ' menit.', code: 'quota' }, used: tk.used, limit: tk.limit, reset: tk.reset }, 429);
  }
  if (KV_URL && KV_TOKEN) await Promise.all([stat('chat'), stat('m:' + String(body.model).slice(0, 40))]);
  const inTok = estTok(JSON.stringify(b.messages).replace(/data:[^"]{200,}/g, 'x')) + (JSON.stringify(b.messages).includes('image_url') ? 800 : 0);

  const gc = new AbortController();
  const run = async () => {
  let r, usedAlt;
  // Vercel Edge memutus bila byte pertama belum datang sekitar 25 dtk. Putus lebih dulu agar pesan errornya jelas dan tidak dihitung.
  const gt = setTimeout(() => gc.abort(), 150000);
  const callGw = () => fetch(GW_URL, {
    method: 'POST', signal: gc.signal,
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + gwKey },
    body: JSON.stringify(body),
  });
  try {
    r = await callGw();
    // Gateway yang menolak stream_options: coba tanpa itu dan ingat supaya request berikutnya tidak gagal dua kali
    if (r.status === 400 && body.stream_options) { delete body.stream_options; const r2 = await callGw(); if (r2.status !== 400) SO_OK = false; r = r2; }
    // Beberapa model menolak parameter upaya: coba lagi tanpa reasoning_effort, lalu tanpa max_tokens
    if (r.status === 400 && body.reasoning_effort) { delete body.reasoning_effort; r = await callGw(); }
    if (r.status === 400 && b.max_tokens && body.max_tokens) { delete body.max_tokens; r = await callGw(); }
    // Model dinonaktifkan / tidak ditemukan di gateway: coba pengganti terdekat lalu model cadangan
    const dead = async x => [400, 403, 404, 503].includes(x.status) && /model_disabled|disabled|not found|does not exist|unknown model|no available/i.test(await x.clone().text().catch(() => ''));
    if (!d.strict && !r.ok && await dead(r)) {
      const known = await gwModels(gwKey);
      for (const alt of [...(FALLBACK[body.model] || []), 'glm-5.3', 'deepseek-v4-flash'].filter(x => !known.length || known.includes(x))) {
        if (alt === body.model) continue;
        const prev = body.model; body.model = alt;
        const r3 = await callGw();
        if (r3.ok) { r = r3; usedAlt = alt; break; }
        body.model = prev;
      }
    }
  } catch {
    clearTimeout(gt);
    return gc.signal.aborted
      ? J({ error: { message: 'Model terlalu lama merespons (lebih dari 150 detik). Coba lagi, pilih model yang lebih cepat, atau turunkan Upaya.', code: 'slow' } }, 504)
      : J({ error: { message: 'Gateway tidak bisa dihubungi' } }, 502);
  }
  clearTimeout(gt);

  let src = r.body;
  const extra = {};
  if (usedAlt) extra['x-model-used'] = usedAlt;
  const tc = tk || (KV_URL && KV_TOKEN ? { key: null } : null);
  if (tc) { tc.model = String(body.model).slice(0, 40); tc.feat = ['chat', 'sug', 'mem', 'cls', 'sum'].includes(d.f) ? d.f : 'chat'; } // fitur pemanggil, untuk statistik admin
  if (tc && r.ok && src) { src = countStream(src, tc, inTok); if (tk) { extra['x-tok-used'] = String(tk.used + inTok); extra['x-tok-limit'] = String(tk.limit); extra['x-tok-reset'] = String(tk.reset); } }
  const convert = an && r.ok && src;
  return new Response(convert ? toAnthropicStream(src) : src, {
    status: r.status,
    headers: { ...cors, ...extra, 'content-type': convert ? 'text/event-stream' : (r.headers.get('content-type') || 'text/event-stream'), 'cache-control': 'no-store' },
  });
  };
  // Model yang cepat dijawab seperti biasa. Model lambat: buka stream dulu (Vercel Edge wajib kirim byte pertama sekitar 25 dtk),
  // kirim tanda "masih menunggu", lalu teruskan jawaban gateway begitu datang.
  const job = run();
  let wait;
  const early = await Promise.race([job, new Promise(ok => { wait = setTimeout(ok, 12000, null); })]);
  clearTimeout(wait);
  if (early) return early;
  const enc = new TextEncoder();
  let ping, rd;
  const stream = new ReadableStream({
    async start(c) {
      const beat = () => c.enqueue(enc.encode(': tunggu\n\n'));
      const fail = m => c.enqueue(enc.encode('data: ' + JSON.stringify({ error: { message: m } }) + '\n\n'));
      beat();
      ping = setInterval(beat, 8000);
      try {
        const res = await job;
        clearInterval(ping);
        if (!res.ok) {
          let m = 'Model gagal menjawab (' + res.status + ')';
          try { m = (await res.json()).error.message || m; } catch {}
          fail(m);
        } else {
          rd = res.body.getReader();
          for (;;) { const { done, value } = await rd.read(); if (done) break; c.enqueue(value); }
        }
        c.close();
      } catch {
        clearInterval(ping);
        try { fail('Sambungan ke model terputus'); c.close(); } catch {}
      }
    },
    cancel() { clearInterval(ping); gc.abort(); if (rd) rd.cancel().catch(() => {}); },
  });
  return new Response(stream, { headers: { ...cors, 'content-type': 'text/event-stream', 'cache-control': 'no-store' } });
}

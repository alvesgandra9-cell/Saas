// Painel administrativo: alunos, vendas, conteúdo, produtos/integrações e ajustes.
const crypto = require('crypto');
const express = require('express');
const { one, all, run, getSetting, setSetting } = require('./db');
const A = require('./access');
const V = require('./views');
const { esc } = V;

const router = express.Router();
router.use(express.urlencoded({ extended: false, limit: '1mb' }));

const MENU = [['/admin', 'Visão geral'], ['/admin/alunos', 'Alunas e alunos'], ['/admin/conteudo', 'Conteúdo'],
  ['/admin/produtos', 'Hotmart e Eduzz'], ['/admin/webhooks', 'Histórico de vendas'], ['/admin/ajustes', 'Ajustes']];
const shell = (current, title, body) => V.layout({
  title, bodyClass: 'admin', body: `<div class="admin-shell">
  <aside class="admin-side"><a class="logo" href="/admin" style="color:#fff;margin-bottom:18px"><i style="background:#fff;color:var(--sage-d)">P</i> Admin</a>
  ${MENU.map(([h, l]) => `<a href="${h}" ${current === h ? 'aria-current="page"' : ''}>${l}</a>`).join('')}
  <hr style="border-color:rgba(255,255,255,.2);margin:16px 0"><a href="/" target="_blank">Ver site ↗</a><a href="/admin/sair">Sair</a></aside>
  <main id="conteudo" class="admin-main">${body}</main></div>`
});

function safeEq(a, b) { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); }

router.get('/login', async (req, res) => res.send(V.layout({
  title: 'Admin', bodyClass: 'admin', body: `<main id="conteudo" class="narrow"><div class="card login-box"><h1>Painel administrativo</h1>
  ${req.query.e ? '<div class="notice">Senha incorreta.</div>' : ''}
  ${!process.env.ADMIN_PASSWORD ? '<div class="notice">Defina ADMIN_PASSWORD no arquivo .env para proteger o painel.</div>' : ''}
  <form method="post" action="/admin/login"><div class="field"><label class="f" for="pw">Senha</label><input class="f" id="pw" type="password" name="password" autocomplete="current-password" required></div><button class="btn full">Entrar</button></form></div></main>`
})));
router.post('/login', async (req, res) => {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || !safeEq(req.body.password || '', pw)) return res.redirect('/admin/login?e=1');
  const t = await A.createSession(null, true);
  res.cookie('plena_admin', t, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: 1000 * 3600 * 24 * 30 });
  res.redirect('/admin');
});
router.use(async (req, res, next) => {
  const s = await A.readSession(req.cookies.plena_admin);
  if (!s || !s.is_admin) return res.redirect('/admin/login');
  next();
});
router.get('/sair', async (req, res) => { await A.destroySession(req.cookies.plena_admin); res.clearCookie('plena_admin'); res.redirect('/admin/login'); });

/* ---------- Visão geral ---------- */
router.get('/', async (req, res) => {
  const c = async (sql, ...p) => (await one(sql, ...p)).c;
  const students = await c(`SELECT COUNT(DISTINCT user_id) c FROM enrollments WHERE status='ativo'`);
  const ment = await c(`SELECT COUNT(DISTINCT user_id) c FROM enrollments WHERE status='ativo' AND access='mentoria'`);
  const h7 = await c(`SELECT COUNT(DISTINCT transaction_id) c FROM enrollments WHERE source='hotmart' AND created_at > datetime('now','-7 days')`);
  const e7 = await c(`SELECT COUNT(DISTINCT transaction_id) c FROM enrollments WHERE source='eduzz' AND created_at > datetime('now','-7 days')`);
  const active7 = await c(`SELECT COUNT(DISTINCT user_id) c FROM progress WHERE done_at > datetime('now','-7 days')`);
  const ev = await all('SELECT * FROM webhook_events ORDER BY id DESC LIMIT 8');
  const quiet = await all(`SELECT u.*, MAX(p.done_at) last FROM users u JOIN enrollments e ON e.user_id=u.id AND e.status='ativo'
    LEFT JOIN progress p ON p.user_id=u.id GROUP BY u.id HAVING last IS NULL OR last < datetime('now','-10 days') ORDER BY u.created_at DESC LIMIT 8`);
  res.send(shell('/admin', 'Visão geral', `
  <h1>Visão geral</h1>
  <div class="grid g3">
    <div class="card"><div class="stat">${students}</div>com acesso ativo</div>
    <div class="card"><div class="stat">${ment}</div>na mentoria</div>
    <div class="card"><div class="stat">${h7} / ${e7}</div>vendas Hotmart / Eduzz (7 dias)</div>
    <div class="card"><div class="stat">${active7}</div>fizeram aula nos últimos 7 dias</div>
  </div>
  <h2>Precisam de um empurrãozinho</h2>
  <p class="muted">Pessoas com acesso que não fazem aula há mais de 10 dias. Um “oi” no WhatsApp faz muita diferença nessa idade.</p>
  ${quiet.length ? `<table class="t"><tr><th>Nome</th><th>E-mail</th><th>Última aula</th><th></th></tr>${quiet.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.last ? esc(u.last.slice(0, 10)) : 'nunca'}</td><td><a href="/admin/alunos/${u.id}">abrir</a></td></tr>`).join('')}</table>` : '<p>Ninguém parado. 🎉</p>'}
  <h2>Últimas notificações de venda</h2>${eventsTable(ev)}`));
});

function eventsTable(ev) {
  if (!ev.length) return '<p class="muted">Nenhuma notificação recebida ainda.</p>';
  return `<table class="t"><tr><th>Quando (UTC)</th><th>Origem</th><th>Evento</th><th>E-mail</th><th>Produto</th><th>Resultado</th></tr>
  ${ev.map(e => `<tr><td>${esc(e.created_at)}</td><td>${esc(e.source)}</td><td>${esc(e.event_name)}</td><td>${esc(e.email)}</td><td>${esc(e.product_id)}</td>
  <td class="${/RECUSADO|ERRO|não está/.test(e.result) ? 'tag-bad' : /liberado|removido/.test(e.result) ? 'tag-ok' : ''}">${esc(e.result)}</td></tr>`).join('')}</table>`;
}

/* ---------- Alunos ---------- */
router.get('/alunos', async (req, res) => {
  const q = String(req.query.q || '').trim();
  const rows = await all(`SELECT u.*, GROUP_CONCAT(DISTINCT CASE WHEN e.status='ativo' THEN e.access END) acc, GROUP_CONCAT(DISTINCT e.source) src,
    (SELECT COUNT(*) FROM progress p WHERE p.user_id=u.id) done
    FROM users u LEFT JOIN enrollments e ON e.user_id=u.id
    WHERE (? = '' OR u.email LIKE ? OR u.name LIKE ?) GROUP BY u.id ORDER BY u.id DESC LIMIT 300`, q, `%${q}%`, `%${q}%`);
  const total = (await one('SELECT COUNT(*) c FROM lessons')).c;
  res.send(shell('/admin/alunos', 'Alunos', `
  <h1>Alunas e alunos</h1>
  <form method="get" style="display:flex;gap:10px;max-width:600px;margin-bottom:18px"><input class="f" name="q" value="${esc(q)}" placeholder="Buscar por nome ou e-mail"><button class="btn">Buscar</button></form>
  <details class="card" style="margin-bottom:22px"><summary><b>+ Liberar acesso manualmente</b> (ex.: venda por Pix direto, cortesia)</summary>
  <form method="post" action="/admin/alunos/novo" class="grid g3" style="margin-top:16px;align-items:end">
    <div><label class="f">Nome</label><input class="f" name="name"></div>
    <div><label class="f">E-mail *</label><input class="f" name="email" type="email" required></div>
    <div><label class="f">WhatsApp</label><input class="f" name="phone" placeholder="11999998888"></div>
    <div><label class="f">Acesso</label><select class="f" name="access"><option value="curso">Curso</option><option value="curso,mentoria">Curso + Mentoria</option></select></div>
    <div><label><input type="checkbox" name="send" checked> Enviar e-mail com o link</label></div>
    <div><button class="btn full">Liberar acesso</button></div>
  </form></details>
  <table class="t"><tr><th>Nome</th><th>E-mail</th><th>Acesso</th><th>Origem</th><th>Aulas</th><th>Último login</th><th></th></tr>
  ${rows.map(u => `<tr><td>${esc(u.name)}</td><td>${esc(u.email)}</td><td>${u.acc ? esc(u.acc) : '<span class="tag-bad">sem acesso</span>'}</td><td>${esc(u.src || '')}</td>
  <td>${u.done}/${total}</td><td>${esc((u.last_login || '').slice(0, 16))}</td><td><a href="/admin/alunos/${u.id}">abrir</a></td></tr>`).join('')}</table>`));
});
router.post('/alunos/novo', async (req, res) => {
  const user = await A.upsertUser({ email: req.body.email, name: req.body.name, phone: req.body.phone });
  await A.grant(user.id, String(req.body.access || 'curso').split(','), 'manual', null);
  const link = await A.createLoginLink(user.id, 30);
  if (req.body.send) { try { await A.sendAccessEmail(user, link, true); } catch (e) { console.error(e.message); } }
  res.redirect('/admin/alunos/' + user.id + '?link=1');
});
router.get('/alunos/:id', async (req, res) => {
  const u = await one('SELECT * FROM users WHERE id=?', Number(req.params.id));
  if (!u) return res.redirect('/admin/alunos');
  const enr = await all('SELECT * FROM enrollments WHERE user_id=? ORDER BY id DESC', u.id);
  const ck = await all('SELECT * FROM checkins WHERE user_id=? ORDER BY id DESC LIMIT 10', u.id);
  const done = (await one('SELECT COUNT(*) c FROM progress WHERE user_id=?', u.id)).c;
  const total = (await one('SELECT COUNT(*) c FROM lessons')).c;
  const link = req.query.link ? await A.createLoginLink(u.id, 30) : '';
  const phone = String(u.phone || '').replace(/\D/g, '');
  const waTo = phone ? `https://wa.me/${phone.length <= 11 ? '55' + phone : phone}?text=${encodeURIComponent(`Olá${u.name ? ', ' + u.name.split(' ')[0] : ''}! Aqui está seu link para entrar no ${V.brand()}: ${link}`)}` : '';
  res.send(shell('/admin/alunos', u.email, `
  <p><a href="/admin/alunos">← voltar</a></p>
  <h1>${esc(u.name || u.email)}</h1>
  <p>${esc(u.email)} · ${esc(u.phone || 'sem telefone')} · ${done}/${total} aulas feitas</p>
  <div class="card" style="margin-bottom:20px">
    <h3 style="margin-top:0">Link de entrada (sem senha)</h3>
    ${link ? `<p>Válido por 30 dias:</p><p><code>${esc(link)}</code></p>
      <div class="btn-row">${waTo ? `<a class="btn wa" href="${waTo}" target="_blank">Enviar pelo WhatsApp</a>` : ''}
      <form method="post" action="/admin/alunos/${u.id}/email"><button class="btn ghost">Enviar por e-mail</button></form></div>`
    : `<a class="btn" href="?link=1">Gerar link de entrada</a>`}
  </div>
  <h2>Acessos</h2>
  <table class="t"><tr><th>Acesso</th><th>Origem</th><th>Transação</th><th>Status</th><th>Desde</th><th></th></tr>
  ${enr.map(e => `<tr><td>${esc(e.access)}</td><td>${esc(e.source)}</td><td>${esc(e.transaction_id || '')}</td><td class="${e.status === 'ativo' ? 'tag-ok' : 'tag-bad'}">${esc(e.status)}</td><td>${esc(e.created_at.slice(0, 10))}</td>
  <td><form method="post" action="/admin/matricula/${e.id}"><button class="btn small-btn ${e.status === 'ativo' ? 'danger' : 'ghost'}" name="status" value="${e.status === 'ativo' ? 'cancelado' : 'ativo'}">${e.status === 'ativo' ? 'Remover' : 'Reativar'}</button></form></td></tr>`).join('')}</table>
  <form method="post" action="/admin/alunos/${u.id}/acesso" style="margin-top:12px;display:flex;gap:10px;max-width:520px">
    <select class="f" name="access"><option value="curso">Curso</option><option value="mentoria">Mentoria</option></select><button class="btn">Adicionar acesso</button></form>
  <h2>Diário (últimos registros)</h2>
  ${ck.length ? `<table class="t"><tr><th>Data</th><th>Dor</th><th>Disposição</th><th>Equilíbrio</th><th>Sono</th><th>Nota</th></tr>${ck.map(c => `<tr><td>${esc(c.created_at)}</td><td>${c.pain}</td><td>${c.energy}</td><td>${c.balance}</td><td>${c.sleep}</td><td>${esc(c.note)}</td></tr>`).join('')}</table>` : '<p class="muted">Sem registros.</p>'}
  <h2>Dados</h2>
  <form method="post" action="/admin/alunos/${u.id}/dados" class="grid g3" style="align-items:end">
    <div><label class="f">Nome</label><input class="f" name="name" value="${esc(u.name)}"></div>
    <div><label class="f">WhatsApp</label><input class="f" name="phone" value="${esc(u.phone)}"></div>
    <div><button class="btn">Salvar</button></div></form>`));
});
router.post('/alunos/:id/email', async (req, res) => {
  const u = await one('SELECT * FROM users WHERE id=?', Number(req.params.id));
  const sent = await A.sendAccessEmail(u, await A.createLoginLink(u.id, 30)).catch(() => false);
  res.send(shell('/admin/alunos', 'E-mail', `<div class="${sent ? 'ok-msg' : 'notice'}">${sent ? 'E-mail enviado.' : 'E-mail não configurado (veja SMTP no .env). O link foi mostrado no terminal do servidor.'}</div><p><a href="/admin/alunos/${u.id}">voltar</a></p>`));
});
router.post('/alunos/:id/acesso', async (req, res) => { await A.grant(Number(req.params.id), [req.body.access === 'mentoria' ? 'mentoria' : 'curso'], 'manual', null); res.redirect('/admin/alunos/' + req.params.id); });
router.post('/alunos/:id/dados', async (req, res) => { await run('UPDATE users SET name=?, phone=? WHERE id=?', req.body.name || '', req.body.phone || '', Number(req.params.id)); res.redirect('/admin/alunos/' + req.params.id); });
router.post('/matricula/:id', async (req, res) => {
  const e = await one('SELECT * FROM enrollments WHERE id=?', Number(req.params.id));
  await run(`UPDATE enrollments SET status=?, updated_at=datetime('now') WHERE id=?`, req.body.status === 'ativo' ? 'ativo' : 'cancelado', e.id);
  res.redirect('/admin/alunos/' + e.user_id);
});

/* ---------- Conteúdo ---------- */
router.get('/conteudo', async (req, res) => {
  const mods = await all('SELECT * FROM modules ORDER BY position, id');
  const lessons = await all('SELECT id,module_id,title,video_url,is_free,minutes FROM lessons ORDER BY position, id');
  res.send(shell('/admin/conteudo', 'Conteúdo', `
  <h1>Conteúdo do curso</h1>
  ${mods.map(m => `<div class="card" style="margin-bottom:18px">
    <form method="post" action="/admin/modulo/${m.id}" class="grid" style="grid-template-columns:70px 1fr 1fr 90px 150px auto;align-items:end;gap:10px">
      <div><label class="f small">Letra</label><input class="f" name="letter" value="${esc(m.letter)}"></div>
      <div><label class="f small">Módulo</label><input class="f" name="title" value="${esc(m.title)}"></div>
      <div><label class="f small">Subtítulo</label><input class="f" name="subtitle" value="${esc(m.subtitle)}"></div>
      <div><label class="f small">Ordem</label><input class="f" name="position" type="number" value="${m.position}"></div>
      <div><label class="f small">Quem vê</label><select class="f" name="access"><option value="curso" ${m.access === 'curso' ? 'selected' : ''}>Curso</option><option value="mentoria" ${m.access === 'mentoria' ? 'selected' : ''}>Só mentoria</option></select></div>
      <div><button class="btn small-btn">Salvar</button></div>
    </form>
    <ul style="margin:14px 0 0;padding-left:1.2em">${lessons.filter(l => l.module_id === m.id).map(l => `<li style="margin:6px 0"><a href="/admin/aula/${l.id}">${esc(l.title)}</a> <span class="small muted">${l.minutes} min ${l.video_url ? '· 🎬 vídeo' : ''} ${l.is_free ? '· <b>grátis</b>' : ''}</span></li>`).join('')}</ul>
    <p style="margin-top:12px"><a class="btn small-btn ghost" href="/admin/aula/nova?modulo=${m.id}">+ Nova aula neste módulo</a></p>
  </div>`).join('')}
  <form method="post" action="/admin/modulo/novo" class="card" style="display:flex;gap:10px;align-items:end"><div style="flex:1"><label class="f">Novo módulo</label><input class="f" name="title" required placeholder="Ex.: Bônus — Joelhos"></div><button class="btn">Criar módulo</button></form>`));
});
router.post('/modulo/novo', async (req, res) => { const p = await one('SELECT COALESCE(MAX(position),0)+1 n FROM modules').n; await run('INSERT INTO modules(letter,title,subtitle,position) VALUES(?,?,?,?)', '•', req.body.title, '', p); res.redirect('/admin/conteudo'); });
router.post('/modulo/:id', async (req, res) => {
  await run('UPDATE modules SET letter=?, title=?, subtitle=?, position=?, access=? WHERE id=?', req.body.letter || '', req.body.title, req.body.subtitle || '', Number(req.body.position) || 0, req.body.access === 'mentoria' ? 'mentoria' : 'curso', Number(req.params.id));
  res.redirect('/admin/conteudo');
});

function lessonForm(l, mods) {
  let ex = []; try { ex = JSON.parse(l.exercises || '[]'); } catch { }
  const exText = ex.map(e => [e.name, e.how, e.seconds || 0, e.safety || ''].join(' | ')).join('\n');
  return `<form method="post" class="card">
  <div class="grid g2"><div class="field"><label class="f">Título</label><input class="f" name="title" value="${esc(l.title)}" required></div>
  <div class="field"><label class="f">Módulo</label><select class="f" name="module_id">${mods.map(m => `<option value="${m.id}" ${m.id === l.module_id ? 'selected' : ''}>${esc(m.letter)} · ${esc(m.title)}</option>`).join('')}</select></div></div>
  <div class="field"><label class="f">Link do vídeo</label><input class="f" name="video_url" value="${esc(l.video_url)}" placeholder="Google Drive, YouTube, Vimeo ou .mp4">
  <p class="small muted">No Google Drive, o vídeo precisa estar como “Qualquer pessoa com o link pode ver”.</p></div>
  <div class="field"><label class="f">Texto da aula</label><textarea class="f" name="body" style="min-height:260px">${esc(l.body)}</textarea><p class="small muted">Deixe uma linha em branco entre os parágrafos.</p></div>
  <div class="field"><label class="f">Exercícios (um por linha: nome | como fazer | segundos do cronômetro | cuidado)</label>
  <textarea class="f" name="exercises" style="min-height:180px">${esc(exText)}</textarea>
  <p class="small muted">Exemplo: <code>Ponte | Deitada, suba o quadril devagar... | 0 | Pare se sentir dor</code> — use 0 se não quiser cronômetro.</p></div>
  <div class="field"><label class="f">Tarefa da semana</label><input class="f" name="task" value="${esc(l.task)}"></div>
  <div class="grid g3"><div class="field"><label class="f">Duração (min)</label><input class="f" type="number" name="minutes" value="${l.minutes || 8}"></div>
  <div class="field"><label class="f">Ordem</label><input class="f" type="number" name="position" value="${l.position || 0}"></div>
  <div class="field"><label><input type="checkbox" name="is_free" ${l.is_free ? 'checked' : ''}> Aula grátis (aparece na página de vendas)</label></div></div>
  <div class="btn-row"><button class="btn">Salvar aula</button>${l.id ? `<button class="btn danger" formaction="/admin/aula/${l.id}/apagar" onclick="return confirm('Apagar esta aula?')">Apagar</button>` : ''}</div></form>`;
}
function parseLesson(b) {
  const exercises = String(b.exercises || '').split('\n').map(s => s.trim()).filter(Boolean).map(line => {
    const [name, how = '', seconds = '0', safety = ''] = line.split('|').map(s => s.trim());
    return { name, how, seconds: Number(seconds) || 0, safety };
  });
  return [b.title, Number(b.module_id), b.video_url || '', b.body || '', JSON.stringify(exercises), b.task || '', Number(b.minutes) || 8, b.is_free ? 1 : 0, Number(b.position) || 0];
}
router.get('/aula/nova', async (req, res) => res.send(shell('/admin/conteudo', 'Nova aula', `<p><a href="/admin/conteudo">← voltar</a></p><h1>Nova aula</h1>${lessonForm({ title: '', module_id: Number(req.query.modulo), exercises: '[]', position: 99 }, await all('SELECT * FROM modules ORDER BY position'))}`)));
router.post('/aula/nova', async (req, res) => { await run('INSERT INTO lessons(title,module_id,video_url,body,exercises,task,minutes,is_free,position) VALUES(?,?,?,?,?,?,?,?,?)', ...parseLesson(req.body)); res.redirect('/admin/conteudo'); });
router.get('/aula/:id', async (req, res) => {
  const l = await one('SELECT * FROM lessons WHERE id=?', Number(req.params.id));
  if (!l) return res.redirect('/admin/conteudo');
  res.send(shell('/admin/conteudo', l.title, `<p><a href="/admin/conteudo">← voltar</a></p><h1>Editar aula</h1>${req.query.ok ? '<div class="ok-msg">Salvo!</div>' : ''}${lessonForm(l, await all('SELECT * FROM modules ORDER BY position'))}`));
});
router.post('/aula/:id', async (req, res) => {
  await run('UPDATE lessons SET title=?, module_id=?, video_url=?, body=?, exercises=?, task=?, minutes=?, is_free=?, position=? WHERE id=?', ...parseLesson(req.body), Number(req.params.id));
  res.redirect('/admin/aula/' + req.params.id + '?ok=1');
});
router.post('/aula/:id/apagar', async (req, res) => { await run('DELETE FROM lessons WHERE id=?', Number(req.params.id)); res.redirect('/admin/conteudo'); });

/* ---------- Produtos / integrações ---------- */
router.get('/produtos', async (req, res) => {
  const ps = await all('SELECT * FROM products ORDER BY id');
  const base = A.BASE_URL();
  const warn = (v) => v ? '<span class="tag-ok">configurado ✓</span>' : '<span class="tag-bad">não configurado</span>';
  res.send(shell('/admin/produtos', 'Hotmart e Eduzz', `
  <h1>Hotmart e Eduzz</h1>
  ${req.query.ok ? '<div class="ok-msg">Salvo!</div>' : ''}
  <div class="grid g2">
    <div class="card"><h2 style="margin-top:0">Hotmart</h2>
      <p>URL do Webhook (cole na Hotmart):<br><code>${esc(base)}/webhooks/hotmart</code></p>
      <p>Hottok (no arquivo .env, <code>HOTMART_HOTTOK</code>): ${warn(process.env.HOTMART_HOTTOK)}</p>
      <ol class="small"><li>Hotmart → Ferramentas → <b>Webhook (API e notificações)</b> → Cadastrar Webhook.</li>
      <li>Versão <b>2.0.0</b>. Eventos: Compra aprovada, Compra completa, Reembolsada, Chargeback, Cancelada, Cancelamento de assinatura.</li>
      <li>Na aba Autenticação, copie o <b>Hottok</b> para o .env.</li><li>Use “Testar envio” e veja o resultado no Histórico de vendas.</li></ol></div>
    <div class="card"><h2 style="margin-top:0">Eduzz</h2>
      <p>URL do Webhook (cole na Eduzz):<br><code>${esc(base)}/webhooks/eduzz</code></p>
      <p>Chave (no .env, <code>EDUZZ_SECRET</code> ou <code>EDUZZ_ORIGIN_SECRET</code>): ${warn(process.env.EDUZZ_SECRET || process.env.EDUZZ_ORIGIN_SECRET)}</p>
      <ol class="small"><li>Acesse <b>integrations.eduzz.com/webhook/configs</b> (Developer Hub).</li>
      <li>Em “Chaves de acesso”, crie uma chave e cole no .env como <code>EDUZZ_SECRET</code>.</li>
      <li>Crie a configuração com a URL acima e os eventos: <b>myeduzz.invoice_paid</b>, invoice_refunded, invoice_chargeback, invoice_canceled.</li></ol></div>
  </div>
  <h2>Produtos</h2>
  <p class="muted">Coloque o <b>ID do produto</b> de cada plataforma para o sistema saber qual acesso liberar. Pode colocar vários IDs separados por vírgula. Enquanto nenhum ID estiver preenchido, qualquer venda libera o Curso.</p>
  ${ps.map(p => `<form method="post" action="/admin/produtos/${p.id}" class="card" style="margin-bottom:18px">
    <h3 style="margin-top:0">${esc(p.name)} <span class="pill">${p.grants === 'curso' ? 'libera: Curso' : 'libera: Curso + Mentoria'}</span></h3>
    <div class="grid g2">
      <div class="field"><label class="f">Nome</label><input class="f" name="name" value="${esc(p.name)}"></div>
      <div class="field"><label class="f">Texto do preço</label><input class="f" name="price_text" value="${esc(p.price_text)}"></div>
      <div class="field" style="grid-column:1/-1"><label class="f">Descrição</label><input class="f" name="description" value="${esc(p.description)}"></div>
      <div class="field"><label class="f">ID(s) do produto na Hotmart</label><input class="f" name="hotmart_ids" value="${esc(p.hotmart_ids)}" placeholder="ex.: 1234567"></div>
      <div class="field"><label class="f">ID(s) do produto na Eduzz</label><input class="f" name="eduzz_ids" value="${esc(p.eduzz_ids)}" placeholder="ex.: 2345678"></div>
      <div class="field"><label class="f">Link do checkout Hotmart</label><input class="f" name="hotmart_checkout" value="${esc(p.hotmart_checkout)}" placeholder="https://pay.hotmart.com/..."></div>
      <div class="field"><label class="f">Link do checkout Eduzz</label><input class="f" name="eduzz_checkout" value="${esc(p.eduzz_checkout)}" placeholder="https://chk.eduzz.com/..."></div>
    </div><button class="btn">Salvar produto</button></form>`).join('')}`));
});
router.post('/produtos/:id', async (req, res) => {
  const b = req.body, clean = (s) => String(s || '').replace(/\s/g, '');
  await run('UPDATE products SET name=?, price_text=?, description=?, hotmart_ids=?, eduzz_ids=?, hotmart_checkout=?, eduzz_checkout=? WHERE id=?',
    b.name, b.price_text || '', b.description || '', clean(b.hotmart_ids), clean(b.eduzz_ids), (b.hotmart_checkout || '').trim(), (b.eduzz_checkout || '').trim(), Number(req.params.id));
  res.redirect('/admin/produtos?ok=1');
});

router.get('/webhooks', async (req, res) => res.send(shell('/admin/webhooks', 'Histórico', `<h1>Histórico de vendas (webhooks)</h1>${eventsTable(await all('SELECT * FROM webhook_events ORDER BY id DESC LIMIT 200'))}`)));

/* ---------- Ajustes ---------- */
router.get('/ajustes', async (req, res) => res.send(shell('/admin/ajustes', 'Ajustes', `
  <h1>Ajustes</h1>${req.query.ok ? '<div class="ok-msg">Salvo!</div>' : ''}
  <form method="post" class="card" style="max-width:720px">
    <div class="field"><label class="f">Nome da marca</label><input class="f" name="brand_name" value="${esc(getSetting('brand_name', 'Método PLENA'))}"></div>
    <div class="field"><label class="f">Nome da fisioterapeuta (aparece na página de vendas)</label><input class="f" name="mentor_name" value="${esc(getSetting('mentor_name', ''))}" placeholder="Dra. Nome Sobrenome — Fisioterapeuta, CREFITO 0000"></div>
    <div class="field"><label class="f">WhatsApp de atendimento (com DDD e país)</label><input class="f" name="whatsapp" value="${esc(getSetting('whatsapp', ''))}" placeholder="5511999998888"></div>
    <button class="btn">Salvar</button></form>`)));
router.post('/ajustes', async (req, res) => { for (const k of ['brand_name', 'mentor_name', 'whatsapp']) await setSetting(k, String(req.body[k] || '').trim()); res.redirect('/admin/ajustes?ok=1'); });

module.exports = router;

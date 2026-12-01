// Método PLENA — servidor principal.
require('./env');
const path = require('path');
const express = require('express');
require('express-async-errors');
const { one, all, run, init } = require('./db');
const { seed } = require('./seed');
const A = require('./access');
const V = require('./views');

const app = express();
app.set('trust proxy', 1);
app.disable('x-powered-by');

// Leitura simples de cookies (sem dependência extra)
app.use(async (req, res, next) => {
  req.cookies = Object.fromEntries(String(req.headers.cookie || '').split(';').map(c => c.trim().split('=')).filter(p => p[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
  req.session = await A.readSession(req.cookies.plena_s);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

app.use('/webhooks', require('./webhooks'));
app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: '1h' }));

// Página de vendas
app.get('/', async (req, res) => {
  const products = await all('SELECT * FROM products ORDER BY id');
  const freeLessons = await all('SELECT id, title FROM lessons WHERE is_free=1 ORDER BY module_id, position');
  res.send(V.salesPage({ products, freeLessons }));
});

// Aula grátis (isca para quem ainda não comprou)
app.get('/aula-gratis/:id', async (req, res) => {
  const l = await one('SELECT * FROM lessons WHERE id=? AND is_free=1', Number(req.params.id));
  if (!l) return res.redirect('/');
  let ex = []; try { ex = JSON.parse(l.exercises || '[]'); } catch { }
  const others = await all('SELECT id,title FROM lessons WHERE is_free=1 AND id<>? ORDER BY module_id, position', l.id);
  res.send(V.layout({
    title: l.title, body: `${V.a11yBar('#conteudo')}
  <header class="topbar"><div class="wrap"><a class="logo" href="/"><i>P</i> ${V.esc(V.brand())}</a><nav><a class="btn small-btn" href="/#planos">Quero o curso completo</a></nav></div></header>
  <main id="conteudo" class="narrow" style="padding-top:30px;padding-bottom:60px">
    <span class="pill terra">Aula grátis</span><h1>${V.esc(l.title)}</h1>
    ${l.video_url ? `<div class="video">${V.videoEmbed(l.video_url)}</div>` : ''}
    <div class="lesson-body">${V.paras(l.body)}</div>
    ${ex.map(e => `<div class="card exercise" style="margin-bottom:14px"><h3 style="margin-top:0">${V.esc(e.name)}</h3><p>${V.esc(e.how)}</p>
      ${e.seconds ? `<div style="display:flex;align-items:center;gap:18px"><button type="button" class="btn" data-timer="${Number(e.seconds)}">▶ Começar</button><span class="timer" aria-live="polite">${e.seconds}s</span></div>` : ''}
      ${e.safety ? `<div class="safety">⚠️ ${V.esc(e.safety)}</div>` : ''}</div>`).join('')}
    <div class="card" style="margin-top:30px;border:3px solid var(--sage)"><h2 style="margin-top:0">Gostou? Isso é só o começo.</h2>
    <p>No curso completo você tem todos os módulos P·L·E·N·A, exercícios guiados e o diário do corpo.</p><a class="btn big full" href="/#planos">Ver planos</a></div>
    ${others.length ? `<h2>Outras aulas grátis</h2><ul>${others.map(o => `<li><a href="/aula-gratis/${o.id}">${V.esc(o.title)}</a></li>`).join('')}</ul>` : ''}
  </main>` }));
});

// Entrada por link mágico
const tries = new Map();
app.get('/entrar', async (req, res) => {
  if (req.session && req.session.user_id) return res.redirect('/app');
  res.send(V.loginPage({ error: req.query.e === 'expirado' ? 'Este link expirou ou não é válido. Peça um novo abaixo — é rapidinho.' : '' }));
});
app.post('/entrar', express.urlencoded({ extended: false }), async (req, res) => {
  const email = A.normEmail(req.body.email);
  const k = req.ip + email; const n = (tries.get(k) || 0) + 1; tries.set(k, n);
  setTimeout(() => tries.delete(k), 15 * 60 * 1000);
  const okMsg = `Pronto! Se <b>${V.esc(email)}</b> tiver uma compra, o link de entrada chega em alguns instantes. Abra seu e-mail e toque em <b>“Entrar na minha área”</b>.`;
  if (n > 5) return res.send(V.loginPage({ error: 'Muitas tentativas. Aguarde alguns minutos e tente de novo.', email }));
  const u = await one('SELECT * FROM users WHERE email=?', email);
  if (u) { try { await A.sendAccessEmail(u, await A.createLoginLink(u.id)); } catch (e) { console.error('Falha ao enviar e-mail:', e.message); } }
  res.send(V.loginPage({ msg: okMsg }));
});
app.get('/entrar/:token', async (req, res) => {
  const userId = await A.consumeLoginToken(req.params.token);
  if (!userId) return res.redirect('/entrar?e=expirado');
  const t = await A.createSession(userId);
  await run(`UPDATE users SET last_login=datetime('now') WHERE id=?`, userId);
  res.cookie('plena_s', t, { httpOnly: true, sameSite: 'lax', secure: req.secure, maxAge: 1000 * 3600 * 24 * 120 });
  res.redirect('/app');
});
app.get('/sair', async (req, res) => { if (req.cookies.plena_s) await A.destroySession(req.cookies.plena_s); res.clearCookie('plena_s'); res.redirect('/'); });

app.use('/app', require('./member'));
app.use('/admin', require('./admin'));

app.get('/saude', async (req, res) => res.json({ ok: true }));
app.use(async (req, res) => res.status(404).send(V.layout({ title: 'Página não encontrada', body: `<main id="conteudo" class="narrow" style="padding:60px 22px"><h1>Página não encontrada</h1><p><a class="btn big" href="/">Voltar ao início</a></p></main>` })));
app.use((err, req, res, next) => { console.error(err); res.status(500).send('Algo deu errado. Tente de novo em instantes.'); });

const PORT = Number(process.env.PORT || 3000);
(async () => {
  await init();
  await seed();
  // O PLENA na Eduzz (produto 3073319) libera o curso. Assim, outras vendas da mesma conta não liberam acesso.
  await run("UPDATE products SET eduzz_ids='3073319' WHERE slug='curso' AND IFNULL(eduzz_ids,'')=''");
  app.listen(PORT, () => {
  console.log(`\n  Método PLENA rodando em ${A.BASE_URL()}`);
  console.log(`  Painel admin: ${A.BASE_URL()}/admin\n`);
  });
})().catch(e => { console.error('Falha ao iniciar:', e); process.exit(1); });

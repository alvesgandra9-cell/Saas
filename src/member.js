// Área da aluna: início, aulas, aula, diário, minha prática, mentoria e ajuda.
const express = require('express');
const { one, all, run } = require('./db');
const A = require('./access');
const V = require('./views');
const { esc, paras } = V;

const router = express.Router();

async function requireUser(req, res, next) {
  if (!req.session || !req.session.user_id) return res.redirect('/entrar');
  req.user = await one('SELECT * FROM users WHERE id=?', req.session.user_id);
  if (!req.user) return res.redirect('/entrar');
  req.access = await A.accessOf(req.user.id);
  if (!req.access.size) {
    return res.send(V.appLayout({ title: 'Acesso', user: req.user, current: '', access: req.access, body: `
      <div class="narrow card"><h1>Seu acesso não está ativo</h1>
      <p>Não encontramos uma compra ativa para <b>${esc(req.user.email)}</b>.</p>
      <p>Se você acabou de comprar, aguarde alguns minutos. Se pagou com boleto, o acesso é liberado quando o banco confirmar o pagamento.</p>
      ${V.waLink('Olá! Meu acesso ao PLENA não está ativo. Meu e-mail: ' + req.user.email) ? `<a class="btn big wa" href="${V.waLink('Olá! Meu acesso ao PLENA não está ativo. Meu e-mail: ' + req.user.email)}">💬 Falar no WhatsApp</a>` : ''}
      <p style="margin-top:20px"><a href="/sair">Sair</a></p></div>` }));
  }
  next();
}
router.use(requireUser);

const page = (req, current, title, body) => V.appLayout({ title, user: req.user, current, body, access: req.access });
const firstName = (u) => (u.name || '').split(' ')[0] || '';

async function courseData(userId, access) {
  const modules = (await all('SELECT * FROM modules ORDER BY position, id')).filter(m => access.has(m.access || 'curso'));
  const lessons = await all('SELECT id, module_id, title, minutes, position FROM lessons ORDER BY position, id');
  const done = new Set((await all('SELECT lesson_id FROM progress WHERE user_id=?', userId)).map(r => r.lesson_id));
  const ordered = [];
  modules.forEach(m => { m.lessons = lessons.filter(l => l.module_id === m.id); m.done = m.lessons.filter(l => done.has(l.id)).length; ordered.push(...m.lessons); });
  return { modules, ordered, done };
}

/* ---------- Início ---------- */
router.get('/', async (req, res) => {
  const { modules, ordered, done } = await courseData(req.user.id, req.access);
  const total = ordered.length, nDone = ordered.filter(l => done.has(l.id)).length;
  const pct = total ? Math.round(nDone / total * 100) : 0;
  const next = ordered.find(l => !done.has(l.id));
  const last = await one('SELECT * FROM checkins WHERE user_id=? ORDER BY id DESC LIMIT 1', req.user.id);
  const today = last && last.created_at.slice(0, 10) === new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
  const hour = Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Sao_Paulo' }));
  const greet = hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite';
  const fav = (await one('SELECT COUNT(*) c FROM favorites WHERE user_id=?', req.user.id)).c;

  res.send(page(req, '/app', 'Início', `
  <div class="hello"><h1 style="margin:0">${greet}${firstName(req.user) ? ', ' + esc(firstName(req.user)) : ''}!</h1></div>
  <p class="muted">Uma aula curta por dia já faz diferença. Vá no seu ritmo.</p>

  <div class="grid g2" style="margin-top:20px">
    <div class="card">
      <h2 style="margin-top:0">${next ? 'Continuar de onde parei' : 'Você concluiu o curso! 🎉'}</h2>
      ${next ? `<p><b>${esc(next.title)}</b><br><span class="muted">${next.minutes} minutos</span></p>
      <a class="btn big full" href="/app/aula/${next.id}">▶ Continuar aula</a>` : `<p>Que tal revisitar suas aulas favoritas em “Minha prática”?</p><a class="btn big full" href="/app/pratica">Minha prática</a>`}
      <p style="margin:22px 0 8px"><b>Seu progresso:</b> ${nDone} de ${total} aulas (${pct}%)</p>
      <div class="progress" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso no curso"><i style="width:${pct}%"></i></div>
    </div>
    <div class="card">
      <h2 style="margin-top:0">Como estou hoje?</h2>
      ${today ? `<div class="ok-msg">Você já registrou hoje. Dor: <b>${last.pain}/10</b>. Obrigada por se escutar!</div>
        <p style="margin-top:16px"><a class="btn ghost full" href="/app/diario">Ver meu diário</a></p>`
      : `<p class="muted">Leva menos de 1 minuto. Ajuda você a perceber sua evolução.</p><a class="btn big full terra" href="/app/diario">📒 Registrar como estou</a>`}
    </div>
  </div>

  ${req.access.has('mentoria') ? `<div class="card" style="margin-top:20px;border:3px solid var(--terra)"><h2 style="margin-top:0">🤝 Sua Mentoria PLENA</h2><p>Veja o tema da semana e marque seu próximo encontro.</p><a class="btn big terra" href="/app/mentoria">Abrir a mentoria</a></div>` : ''}

  <h2>Módulos</h2>
  <div class="grid g2">
    ${modules.map(m => `<a class="card mod-card ${m.done === m.lessons.length && m.lessons.length ? 'done' : ''}" href="/app/aulas#m${m.id}">
      <div class="mod-letter" aria-hidden="true">${esc(m.letter || '•')}</div>
      <div><b style="font-size:1.1rem">${esc(m.title)}</b><br><span class="muted small">${esc(m.subtitle || '')}</span><br>
      <span class="small">${m.done} de ${m.lessons.length} feitas ${m.done === m.lessons.length && m.lessons.length ? '✓' : ''}</span></div></a>`).join('')}
  </div>
  ${fav ? `<p style="margin-top:24px"><a class="btn ghost" href="/app/pratica">⭐ Minha prática (${fav})</a></p>` : ''}
  `));
});

/* ---------- Lista de aulas (checklist) ---------- */
router.get('/aulas', async (req, res) => {
  const { modules, done } = await courseData(req.user.id, req.access);
  res.send(page(req, '/app/aulas', 'Aulas', `
  <h1>Minhas aulas</h1>
  <p class="muted">Toque em uma aula para assistir. O círculo verde ✓ mostra o que você já fez.</p>
  ${modules.map(m => `
    <section id="m${m.id}" style="margin-top:30px">
      <h2 style="display:flex;gap:14px;align-items:center"><span class="mod-letter" style="flex-basis:56px;height:56px;font-size:1.5rem" aria-hidden="true">${esc(m.letter || '•')}</span>${esc(m.title)}</h2>
      <ul class="lesson-list">
      ${m.lessons.map((l, i) => `<li><a href="/app/aula/${l.id}" class="${done.has(l.id) ? 'done' : ''}">
        <span class="check" aria-hidden="true">${done.has(l.id) ? '✓' : i + 1}</span>
        <span><b>${esc(l.title)}</b>${done.has(l.id) ? '<span class="sr-only"> (feita)</span>' : ''}</span>
        <span class="meta">${l.minutes} min</span></a></li>`).join('')}
      </ul>
    </section>`).join('')}
  `));
});

/* ---------- Aula ---------- */
router.get('/aula/:id', async (req, res) => {
  const l = await one('SELECT * FROM lessons WHERE id=?', Number(req.params.id));
  if (!l) return res.redirect('/app/aulas');
  const m = await one('SELECT * FROM modules WHERE id=?', l.module_id);
  if (!req.access.has(m.access || 'curso')) return res.redirect('/app');
  const { ordered, done } = await courseData(req.user.id, req.access);
  const idx = ordered.findIndex(x => x.id === l.id);
  const prev = ordered[idx - 1], next = ordered[idx + 1];
  const isDone = done.has(l.id);
  const isFav = !!await one('SELECT 1 FROM favorites WHERE user_id=? AND lesson_id=?', req.user.id, l.id);
  let exercises = []; try { exercises = JSON.parse(l.exercises || '[]'); } catch { }

  res.send(page(req, '/app/aulas', l.title, `
  <div class="narrow" style="padding:0">
    <p><a href="/app/aulas#m${m.id}">← ${esc(m.title)}</a></p>
    <span class="pill">${esc(m.letter || '')} · ${esc(m.title)}</span>
    <h1>${esc(l.title)}</h1>
    <div class="btn-row" style="margin-bottom:22px">
      <button class="btn ghost" type="button" data-speak="#texto-aula" aria-pressed="false">🔊 <span class="lbl">Ouvir</span> a aula</button>
      <form method="post" action="/app/aula/${l.id}/favorito"><button class="btn ghost">${isFav ? '★ Na minha prática' : '☆ Guardar na minha prática'}</button></form>
    </div>
    ${l.video_url ? `<div class="video">${V.videoEmbed(l.video_url)}</div>` : ''}
    <div id="texto-aula">
      <div class="lesson-body">${paras(l.body)}</div>
      ${exercises.length ? `<h2>Vamos praticar</h2>
      <div class="notice small" style="margin-bottom:16px">Faça devagar e sem dor. Os exercícios são educativos e não substituem uma avaliação individual.</div>
      <div class="grid" style="gap:16px">
      ${exercises.map(e => `<div class="card exercise">
        <h3 style="margin-top:0">${esc(e.name)}</h3>
        <p>${esc(e.how)}</p>
        ${e.seconds ? `<div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap"><button type="button" class="btn" data-timer="${Number(e.seconds)}">▶ Começar</button><span class="timer" aria-live="polite">${e.seconds >= 60 ? Math.floor(e.seconds / 60) + ':' + String(e.seconds % 60).padStart(2, '0') : e.seconds + 's'}</span></div>` : ''}
        ${e.safety ? `<div class="safety">⚠️ ${esc(e.safety)}</div>` : ''}
      </div>`).join('')}</div>` : ''}
      ${l.task ? `<div class="task" style="margin-top:26px"><h3 style="margin-top:0">📝 Para esta semana</h3><p style="margin:0">${esc(l.task)}</p></div>` : ''}
    </div>

    <form method="post" action="/app/aula/${l.id}/feita" style="margin-top:30px">
      ${isDone ? `<div class="ok-msg">✓ Você já marcou esta aula como feita.</div>
        <button class="btn ghost small-btn" name="undo" value="1" style="margin-top:10px">Desmarcar</button>`
      : `<button class="btn big full">✓ Marcar como feita${next ? ' e ir para a próxima' : ''}</button>`}
    </form>
    <div class="lesson-nav">
      ${prev ? `<a class="btn ghost" href="/app/aula/${prev.id}">← Aula anterior</a>` : '<span></span>'}
      ${next ? `<a class="btn ghost" href="/app/aula/${next.id}">Próxima aula →</a>` : ''}
    </div>
  </div>`));
});

router.post('/aula/:id/feita', express.urlencoded({ extended: false }), async (req, res) => {
  const id = Number(req.params.id);
  if (req.body.undo) { await run('DELETE FROM progress WHERE user_id=? AND lesson_id=?', req.user.id, id); return res.redirect('/app/aula/' + id); }
  await run('INSERT OR IGNORE INTO progress(user_id,lesson_id) VALUES(?,?)', req.user.id, id);
  const { ordered } = await courseData(req.user.id, req.access);
  const idx = ordered.findIndex(x => x.id === id);
  const next = ordered[idx + 1];
  res.redirect(next ? '/app/aula/' + next.id : '/app');
});
router.post('/aula/:id/favorito', async (req, res) => {
  const id = Number(req.params.id);
  if (await one('SELECT 1 FROM favorites WHERE user_id=? AND lesson_id=?', req.user.id, id)) await run('DELETE FROM favorites WHERE user_id=? AND lesson_id=?', req.user.id, id);
  else await run('INSERT INTO favorites(user_id,lesson_id) VALUES(?,?)', req.user.id, id);
  res.redirect('/app/aula/' + id);
});

/* ---------- Diário ---------- */
const FACES = ['😀', '🙂', '🙂', '😐', '😐', '😕', '😕', '😣', '😣', '😫', '😫'];
const choice = (name, labels, icons) => `<div class="choice">${labels.map((lb, i) => `
  <input type="radio" id="${name}${i + 1}" name="${name}" value="${i + 1}" ${i === 2 ? 'checked' : ''}><label for="${name}${i + 1}"><span aria-hidden="true">${icons[i]}</span>${lb}</label>`).join('')}</div>`;

router.get('/diario', async (req, res) => {
  const items = await all('SELECT * FROM checkins WHERE user_id=? ORDER BY id DESC LIMIT 30', req.user.id);
  const last14 = items.slice(0, 14).reverse();
  res.send(page(req, '/app/diario', 'Diário', `
  <div class="narrow" style="padding:0">
  <h1>Como estou hoje?</h1>
  ${req.query.ok ? '<div class="ok-msg" role="status">Registrado! Obrigada por se escutar hoje. 💚</div>' : ''}
  <form method="post" action="/app/diario" class="card" style="margin-top:16px">
    <fieldset><legend>Dor agora (0 = nenhuma, 10 = muito forte)</legend>
      <div class="scale">${Array.from({ length: 11 }, (_, i) => `<input type="radio" id="p${i}" name="pain" value="${i}" ${i === 0 ? 'checked' : ''}><label for="p${i}"><span aria-hidden="true">${FACES[i]}</span>${i}</label>`).join('')}</div>
    </fieldset>
    <fieldset><legend>Disposição</legend>${choice('energy', ['Muito baixa', 'Baixa', 'Normal', 'Boa', 'Ótima'], ['🪫', '😴', '🙂', '😊', '⚡'])}</fieldset>
    <fieldset><legend>Equilíbrio / firmeza ao andar</legend>${choice('balance', ['Instável', 'Pouco firme', 'Normal', 'Firme', 'Muito firme'], ['〰️', '🌫️', '🙂', '🦶', '🌳'])}</fieldset>
    <fieldset><legend>Como dormi</legend>${choice('sleep', ['Muito mal', 'Mal', 'Mais ou menos', 'Bem', 'Muito bem'], ['😫', '😕', '😐', '🙂', '😴'])}</fieldset>
    <div class="field"><label class="f" for="note">Quer anotar algo? (opcional)</label>
      <textarea class="f" id="note" name="note" placeholder="Ex.: hoje senti o pé mais firme na caminhada"></textarea></div>
    <button class="btn big full">Salvar no meu diário</button>
  </form>

  ${last14.length >= 2 ? `<h2>Minha dor nos últimos registros</h2>
  <div class="chart" role="img" aria-label="Gráfico da dor nos últimos ${last14.length} registros">
    ${last14.map(c => `<div style="height:${Math.max(3, c.pain * 10)}%" title="${esc(c.created_at.slice(0, 10))}: dor ${c.pain}"><span>${c.pain}</span></div>`).join('')}
  </div><p class="small muted">Do mais antigo (esquerda) para o mais recente (direita).</p>` : ''}

  ${items.length ? `<h2>Registros</h2><div class="grid" style="gap:10px">${items.map(c => `
    <div class="card" style="padding:16px 20px"><b>${new Date(c.created_at.replace(' ', 'T')).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</b><br>
    Dor ${c.pain}/10 · Disposição ${c.energy}/5 · Equilíbrio ${c.balance}/5 · Sono ${c.sleep}/5
    ${c.note ? `<br><span class="muted">“${esc(c.note)}”</span>` : ''}</div>`).join('')}</div>` : ''}
  ${items.some(c => c.pain >= 7) ? `<div class="notice" style="margin-top:20px">Você registrou dor forte recentemente. Se a dor continuar, procure seu médico ou fisioterapeuta${req.access.has('mentoria') ? ' e conte na sua mentoria' : ''}.</div>` : ''}
  </div>`));
});
router.post('/diario', express.urlencoded({ extended: false }), async (req, res) => {
  const n = (v, min, max) => Math.min(max, Math.max(min, Number(v) || 0));
  await run('INSERT INTO checkins(user_id,pain,energy,balance,sleep,note) VALUES(?,?,?,?,?,?)', req.user.id,
    n(req.body.pain, 0, 10), n(req.body.energy, 1, 5), n(req.body.balance, 1, 5), n(req.body.sleep, 1, 5), String(req.body.note || '').slice(0, 1000));
  res.redirect('/app/diario?ok=1');
});

/* ---------- Minha prática ---------- */
router.get('/pratica', async (req, res) => {
  const favs = await all(`SELECT l.*, m.letter, m.title mtitle FROM favorites f JOIN lessons l ON l.id=f.lesson_id JOIN modules m ON m.id=l.module_id WHERE f.user_id=? ORDER BY m.position, l.position`, req.user.id);
  res.send(page(req, '/app/pratica', 'Minha prática', `
  <h1>Minha prática</h1>
  <p class="muted">Suas aulas favoritas, em um só lugar. Para guardar uma aula aqui, toque em “☆ Guardar na minha prática” dentro dela.</p>
  ${favs.length ? `<ul class="lesson-list">${favs.map(l => `<li><a href="/app/aula/${l.id}"><span class="check" aria-hidden="true">★</span><span><b>${esc(l.title)}</b><br><span class="small muted">${esc(l.mtitle)}</span></span><span class="meta">${l.minutes} min</span></a></li>`).join('')}</ul>`
  : `<div class="card center"><p style="font-size:2rem;margin:0">☆</p><p>Você ainda não guardou nenhuma aula.</p><a class="btn big" href="/app/aulas">Ver aulas</a></div>`}
  `));
});

/* ---------- Mentoria ---------- */
const WEEKS = ['Avaliação e percepção corporal', 'Pé e apoio', 'Pelve e centro', 'Coluna e equilíbrio', 'Respiração e naturalidade', 'Leitura corporal', 'Autonomia e autocuidado', 'Integração PLENA'];
router.get('/mentoria', async (req, res) => {
  if (!req.access.has('mentoria')) {
    const p = await one(`SELECT * FROM products WHERE slug='mentoria'`) || {};
    return res.send(page(req, '/app/mentoria', 'Mentoria', `
    <div class="narrow card"><span class="pill terra">Mentoria PLENA</span>
    <h1>Seu corpo é único</h1>
    <p>Existe uma diferença entre conhecer uma metodologia e conseguir aplicá-la profundamente ao seu próprio corpo. Na Mentoria, são 8 semanas de acompanhamento individual.</p>
    ${p.hotmart_checkout ? `<a class="btn big full terra" href="${esc(p.hotmart_checkout)}">Quero a Mentoria (Hotmart)</a><div style="height:10px"></div>` : ''}
    ${p.eduzz_checkout ? `<a class="btn big full ghost" href="${esc(p.eduzz_checkout)}">Quero a Mentoria (Eduzz)</a>` : ''}
    ${V.waLink('Olá! Quero saber sobre a Mentoria PLENA.') ? `<div style="height:10px"></div><a class="btn big full wa" href="${V.waLink('Olá! Quero saber sobre a Mentoria PLENA.')}">💬 Conversar no WhatsApp</a>` : ''}
    </div>`));
  }
  const start = (await one(`SELECT MIN(created_at) d FROM enrollments WHERE user_id=? AND access='mentoria' AND status='ativo'`, req.user.id)).d;
  const week = Math.min(8, Math.max(1, Math.floor((Date.now() - new Date(start + 'Z').getTime()) / (7 * 864e5)) + 1));
  const wa = V.waLink(`Olá! Sou ${req.user.name || req.user.email}, aluna da Mentoria PLENA. Quero marcar meu encontro da semana ${week}.`);
  res.send(page(req, '/app/mentoria', 'Mentoria', `
  <div class="narrow" style="padding:0">
  <span class="pill terra">Mentoria PLENA</span>
  <h1>Semana ${week} de 8: ${esc(WEEKS[week - 1])}</h1>
  ${wa ? `<a class="btn big full wa" href="${wa}">📅 Marcar meu encontro pelo WhatsApp</a>` : ''}
  <h2>O ritual de cada encontro</h2>
  <div class="ritual">
    <div><b>1. Chegar</b>Como você está hoje?</div>
    <div><b>2. Observar</b>O que o corpo está mostrando?</div>
    <div><b>3. Experimentar</b>Uma prática</div>
    <div><b>4. Perceber</b>O que mudou?</div>
    <div><b>5. Integrar</b>Levar para a vida</div>
    <div><b>6. Próximo passo</b>Uma prática para a semana</div>
  </div>
  <p style="margin-top:16px">Antes do encontro, registre <a href="/app/diario">como você está hoje</a> — isso ajuda muito no acompanhamento.</p>
  <h2>Suas 8 semanas</h2>
  <ol class="timeline">${WEEKS.map((w, i) => `<li class="${i + 1 === week ? 'now' : ''}"><b>Semana ${i + 1}</b> ${esc(w)} ${i + 1 < week ? '<span class="tag-ok" style="margin-left:auto">✓</span>' : i + 1 === week ? '<span class="pill terra" style="margin-left:auto">agora</span>' : ''}</li>`).join('')}</ol>
  </div>`));
});

/* ---------- Ajuda ---------- */
router.get('/ajuda', async (req, res) => {
  const wa = V.waLink(`Olá! Sou ${req.user.name || req.user.email} e preciso de ajuda na plataforma PLENA.`);
  res.send(page(req, '/app/ajuda', 'Ajuda', `
  <div class="narrow" style="padding:0">
  <h1>Precisa de ajuda?</h1>
  ${wa ? `<a class="btn big full wa" href="${wa}">💬 Falar com a gente no WhatsApp</a>` : ''}
  <h2>Perguntas comuns</h2>
  <details class="faq"><summary>Como deixo a letra maior?</summary><p>No topo da tela, toque nos botões “A”. O último “A” deixa a letra bem grande. O aparelho lembra da sua escolha.</p></details>
  <details class="faq"><summary>Como ouço a aula em vez de ler?</summary><p>Toque em “🔊 Ouvir”. Para parar, toque de novo.</p></details>
  <details class="faq"><summary>O vídeo não abre</summary><p>Verifique a internet. Tente tocar no vídeo e depois no botão de tela cheia. Se não funcionar, chame no WhatsApp.</p></details>
  <details class="faq"><summary>Senti dor durante um exercício</summary><p>Pare e descanse. Os exercícios devem ser feitos sem dor. Se a dor continuar, procure seu médico ou fisioterapeuta.</p></details>
  <details class="faq"><summary>Como entro de novo amanhã?</summary><p>Neste aparelho você continua conectada. Em outro aparelho, abra a página de entrada, digite seu e-mail e toque no link que chegar.</p></details>
  <h2>Minha conta</h2>
  <div class="card"><p><b>${esc(req.user.name || '')}</b><br>${esc(req.user.email)}</p>
  <p class="small muted">Acesso: ${[...req.access].map(a => a === 'curso' ? 'Curso PLENA' : 'Mentoria PLENA').join(' + ')}</p>
  <a class="btn ghost" href="/sair">Sair deste aparelho</a></div>
  </div>`));
});

module.exports = router;

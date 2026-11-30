// Todas as telas (HTML gerado no servidor, leve e rápido em qualquer celular).
const { getSetting } = require('./db');

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const paras = (t) => String(t || '').split(/\n\s*\n/).map(p => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');
const brand = () => getSetting('brand_name', 'Método PLENA');
const waNumber = () => getSetting('whatsapp', '').replace(/\D/g, '');
const waLink = (msg) => waNumber() ? `https://wa.me/${waNumber()}?text=${encodeURIComponent(msg)}` : '';

function videoEmbed(url) {
  if (!url) return '';
  let m;
  if ((m = url.match(/drive\.google\.com\/file\/d\/([^/]+)/))) return `<iframe src="https://drive.google.com/file/d/${m[1]}/preview" allow="autoplay; fullscreen" allowfullscreen title="Vídeo da aula"></iframe>`;
  if ((m = url.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/shorts\/)([\w-]{6,})/))) return `<iframe src="https://www.youtube-nocookie.com/embed/${m[1]}?rel=0" allow="fullscreen" allowfullscreen title="Vídeo da aula"></iframe>`;
  if ((m = url.match(/vimeo\.com\/(\d+)/))) return `<iframe src="https://player.vimeo.com/video/${m[1]}" allow="fullscreen" allowfullscreen title="Vídeo da aula"></iframe>`;
  if (/\.(mp4|webm)(\?|$)/i.test(url)) return `<video src="${esc(url)}" controls preload="metadata"></video>`;
  return `<iframe src="${esc(url)}" allowfullscreen title="Vídeo da aula"></iframe>`;
}

const a11yBar = (speakTarget = 'main') => `
<div class="a11y" role="region" aria-label="Ajustes de leitura">
  <div class="wrap">
    <span>Tamanho da letra:</span>
    <button type="button" data-fs-set="1" aria-label="Letra normal">A</button>
    <button type="button" data-fs-set="2" aria-label="Letra grande" style="font-size:1.15em">A</button>
    <button type="button" data-fs-set="3" aria-label="Letra muito grande" style="font-size:1.35em">A</button>
    <button type="button" data-contrast-toggle aria-pressed="false">🌗 Contraste</button>
    <button type="button" data-speak="${speakTarget}" aria-pressed="false">🔊 <span class="lbl">Ouvir</span></button>
  </div>
</div>`;

function layout({ title, body, bodyClass = '', head = '' }) {
  return `<!doctype html>
<html lang="pt-BR" data-fs="1">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · ${esc(brand())}</title>
<meta name="theme-color" content="#47664a">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><circle cx='32' cy='32' r='32' fill='%2347664a'/><text x='32' y='44' font-size='36' text-anchor='middle' fill='white' font-family='Georgia'>P</text></svg>">
${head}
</head>
<body class="${bodyClass}">
<a class="skip" href="#conteudo">Pular para o conteúdo</a>
${body}
<script src="/js/app.js"></script>
</body></html>`;
}

/* ===================== PÁGINA DE VENDAS ===================== */
function salesPage({ products, freeLessons }) {
  const curso = products.find(p => p.slug === 'curso') || {};
  const mentoria = products.find(p => p.slug === 'mentoria') || {};
  const mentor = getSetting('mentor_name', '');
  const payButtons = (p) => {
    const b = [];
    if (p.hotmart_checkout) b.push(`<a class="btn big full ${p.slug === 'mentoria' ? 'terra' : ''}" href="${esc(p.hotmart_checkout)}" rel="noopener">Quero entrar — pagar pela Hotmart</a>`);
    if (p.eduzz_checkout) b.push(`<a class="btn big full ghost" href="${esc(p.eduzz_checkout)}" rel="noopener">Pagar pela Eduzz</a>`);
    if (!b.length) b.push(`<a class="btn big full ${p.slug === 'mentoria' ? 'terra' : ''}" href="${waLink('Olá! Tenho interesse no ' + p.name) || '#'}">Quero saber mais</a>`);
    return b.join('<div style="height:10px"></div>');
  };
  const wa = waLink('Olá! Quero saber mais sobre o Método PLENA.');
  const body = `
${a11yBar('#conteudo')}
<header class="topbar"><div class="wrap">
  <a class="logo" href="/"><i>P</i> ${esc(brand())}</a>
  <nav aria-label="Principal">
    <a class="link" href="#metodo">O método</a>
    <a class="link" href="#planos">Planos</a>
    <a class="link" href="#duvidas">Dúvidas</a>
    <a class="btn small-btn ghost" href="/entrar">Já sou aluna · Entrar</a>
  </nav>
</div></header>

<main id="conteudo">
<section class="hero"><div class="wrap">
  <div>
    <span class="pill terra">Fisioterapia e consciência corporal · 50+</span>
    <h1>O corpo fala. O Método PLENA ensina você a escutar.</h1>
    <p class="lead">Aulas curtas, exercícios guiados e um passo a passo simples para cuidar dos pés, da coluna e do equilíbrio — no seu ritmo, de casa, com letra grande e voz que lê para você.</p>
    <div class="btn-row">
      <a class="btn big" href="#planos">Ver como participar</a>
      ${freeLessons[0] ? `<a class="btn big ghost" href="/aula-gratis/${freeLessons[0].id}">▶ Assistir aula grátis</a>` : ''}
    </div>
    <p class="small muted" style="margin-top:14px">Perceba. Respire. Mova-se. Acolha-se.</p>
  </div>
  <div class="hero-art" role="img" aria-label="Ilustração de sol e folhas, representando calma e natureza">
    <div class="sun"></div><div class="leaf"></div><div class="leaf b"></div>
    <div class="quote">“Menos esforço. Mais percepção.”</div>
  </div>
</div></section>

<section class="section alt" id="metodo"><div class="wrap">
  <p class="kicker">O método</p>
  <h2>Cinco letras, um corpo inteiro</h2>
  <p class="muted" style="max-width:720px">Uma metodologia de percepção, movimento e autonomia. Você primeiro entende o corpo, depois experimenta no seu próprio corpo.</p>
  <div class="plena-letters" style="margin-top:28px">
    <div class="card"><b>P</b><strong>Pé</strong><span class="small muted">Pé, pelve, percussão, pele e prevenção</span></div>
    <div class="card"><b>L</b><strong>Leitura corporal</strong><span class="small muted">O que sua postura está dizendo</span></div>
    <div class="card"><b>E</b><strong>Equilíbrio</strong><span class="small muted">Olhos, coluna e o seu centro</span></div>
    <div class="card"><b>N</b><strong>Naturalidade</strong><span class="small muted">Respiração e movimento sem esforço</span></div>
    <div class="card"><b>A</b><strong>Autonomia</strong><span class="small muted">Autocuidado e uma prática só sua</span></div>
  </div>
</div></section>

<section class="section"><div class="wrap">
  <p class="kicker">Feito para você</p>
  <h2>Uma plataforma pensada para quem tem 50 anos ou mais</h2>
  <div class="grid g2" style="margin-top:24px">
    <div class="feat"><div class="ic">🔑</div><div><h3>Entrar sem senha</h3><p class="muted">Você recebe um link no e-mail. Um toque e pronto — nada de decorar senha.</p></div></div>
    <div class="feat"><div class="ic">🔠</div><div><h3>Letra grande e contraste</h3><p class="muted">Aumente a letra com um toque. Botões grandes, fáceis de acertar no celular.</p></div></div>
    <div class="feat"><div class="ic">🔊</div><div><h3>A aula lê para você</h3><p class="muted">Toque em “Ouvir” e o texto da aula é lido em voz alta.</p></div></div>
    <div class="feat"><div class="ic">⏱️</div><div><h3>Exercícios com cronômetro falado</h3><p class="muted">Sem precisar olhar o relógio: a voz avisa quando começar e quando terminar.</p></div></div>
    <div class="feat"><div class="ic">📒</div><div><h3>Diário “Como estou hoje?”</h3><p class="muted">Anote dor, disposição e equilíbrio e veja sua evolução ao longo das semanas.</p></div></div>
    <div class="feat"><div class="ic">🛡️</div><div><h3>Segurança em primeiro lugar</h3><p class="muted">Cada exercício de equilíbrio vem com a indicação de apoio na parede ou cadeira.</p></div></div>
  </div>
</div></section>

<section class="section alt"><div class="wrap grid g2" style="align-items:center">
  <div>
    <p class="kicker">Como funciona</p>
    <h2>Simples do começo ao fim</h2>
    <ol class="steps">
      <li>Escolha o plano e pague pela Hotmart ou Eduzz.</li>
      <li>Em poucos minutos chega um e-mail com o seu link de acesso.</li>
      <li>Toque no link: você já está dentro, no celular, tablet ou computador.</li>
      <li>Faça uma aula curta por dia (6 a 12 minutos) e marque como feita.</li>
    </ol>
  </div>
  <div class="card">
    <h3 class="serif">“Como eu estou chegando hoje?”</h3>
    <p class="muted">Em vez de perguntar apenas “o que está doendo?”, o PLENA convida você a perceber o corpo inteiro: o apoio dos pés, a respiração, os olhos, a coluna, o centro.</p>
    ${mentor ? `<p class="small"><b>${esc(mentor)}</b></p>` : ''}
  </div>
</div></section>

<section class="section" id="planos"><div class="wrap">
  <p class="kicker">Planos</p>
  <h2>Escolha o seu caminho</h2>
  <div class="grid g2" style="margin-top:24px">
    <div class="card offer">
      <span class="pill">Curso</span>
      <h3 class="serif" style="font-size:1.5rem">${esc(curso.name || 'Curso PLENA')}</h3>
      <div class="price">${esc(curso.price_text || '')}</div>
      <p class="muted">${esc(curso.description || '')}</p>
      <ul>
        <li>Módulos P · L · E · N · A com aulas curtas</li>
        <li>Exercícios guiados com cronômetro falado</li>
        <li>Vídeos de lombar e quadril</li>
        <li>Diário do corpo e checklist de progresso</li>
      </ul>
      <p class="pay-label">Pagamento seguro</p>
      ${payButtons(curso)}
    </div>
    <div class="card offer premium">
      <span class="pill terra">Acompanhamento individual</span>
      <h3 class="serif" style="font-size:1.5rem">${esc(mentoria.name || 'Mentoria PLENA')}</h3>
      <div class="price" style="color:var(--terra)">${esc(mentoria.price_text || '')}</div>
      <p class="muted">${esc(mentoria.description || '')}</p>
      <ul>
        <li>8 semanas, um tema por semana</li>
        <li>Encontros com o ritual: chegar, observar, experimentar, perceber, integrar</li>
        <li>Uma pequena prática personalizada a cada semana</li>
        <li>Todo o curso PLENA incluído</li>
      </ul>
      <p class="pay-label">Pagamento seguro</p>
      ${payButtons(mentoria)}
    </div>
  </div>
</div></section>

<section class="section alt" id="duvidas"><div class="narrow">
  <h2>Dúvidas frequentes</h2>
  <details class="faq"><summary>Nunca fiz curso pela internet. Vou conseguir?</summary><p>Sim. Você recebe um link no e-mail, toca nele e já está dentro. Não tem senha. Se precisar, é só chamar no WhatsApp.</p></details>
  <details class="faq"><summary>Tenho dor na lombar / no joelho. Posso fazer?</summary><p>Os exercícios são suaves e cada um traz orientações de segurança. O curso não substitui uma avaliação individual: em caso de dor forte, procure seu médico ou fisioterapeuta. Na Mentoria, o acompanhamento é personalizado.</p></details>
  <details class="faq"><summary>Por quanto tempo tenho acesso?</summary><p>Você assiste quando quiser, quantas vezes quiser, durante todo o período do seu plano.</p></details>
  <details class="faq"><summary>Posso assistir na televisão ou no tablet?</summary><p>Pode. A plataforma funciona no celular, tablet e computador. Os vídeos podem ficar em tela cheia.</p></details>
  <details class="faq"><summary>E se eu não gostar?</summary><p>Você tem a garantia oferecida pela plataforma de pagamento (Hotmart ou Eduzz). O pedido de reembolso é feito direto por lá.</p></details>
  ${wa ? `<p class="center" style="margin-top:28px"><a class="btn big wa" href="${wa}">💬 Tirar dúvida no WhatsApp</a></p>` : ''}
</div></section>
</main>

<footer class="site"><div class="wrap">
  <p><b>${esc(brand())}</b> — uma metodologia de percepção, movimento e autonomia.</p>
  <p>Este conteúdo é educativo e não substitui consulta, diagnóstico ou tratamento individual.</p>
  <p><a href="/entrar">Área da aluna</a> · <a href="/admin">Administração</a></p>
</div></footer>`;
  return layout({ title: 'O corpo fala', body });
}

/* ===================== LOGIN ===================== */
function loginPage({ msg = '', error = '', email = '' } = {}) {
  const wa = waLink('Olá! Não estou conseguindo entrar na plataforma PLENA.');
  return layout({
    title: 'Entrar', body: `${a11yBar('#conteudo')}
<main id="conteudo" class="narrow"><div class="card login-box">
  <a class="logo" href="/"><i>P</i> ${esc(brand())}</a>
  <h1 style="margin-top:24px">Entrar na minha área</h1>
  ${msg ? `<div class="ok-msg" role="status">${msg}</div>` : ''}
  ${error ? `<div class="notice" role="alert">${error}</div>` : ''}
  <p>Digite o e-mail que você usou na compra. Vamos mandar um <b>link de entrada</b> — não precisa de senha.</p>
  <form method="post" action="/entrar">
    <div class="field"><label class="f" for="email">Seu e-mail</label>
    <input class="f" id="email" name="email" type="email" inputmode="email" autocomplete="email" required value="${esc(email)}" placeholder="exemplo@gmail.com"></div>
    <button class="btn big full">Receber meu link de entrada</button>
  </form>
  <p class="small muted" style="margin-top:20px">Não chegou? Olhe a caixa de <b>Spam</b> ou <b>Promoções</b>. Comprou há pouco? Pode levar alguns minutos.</p>
  ${wa ? `<a class="btn full wa" href="${wa}">💬 Pedir ajuda no WhatsApp</a>` : ''}
</div></main>` });
}

/* ===================== ÁREA DO ALUNO ===================== */
const NAV = [
  ['/app', '🏠', 'Início'], ['/app/aulas', '📚', 'Aulas'], ['/app/diario', '📒', 'Diário'],
  ['/app/pratica', '⭐', 'Prática'], ['/app/ajuda', '💬', 'Ajuda']
];
function appLayout({ title, user, current, body, access }) {
  const nav = NAV.slice();
  if (access && access.has('mentoria')) nav.splice(4, 0, ['/app/mentoria', '🤝', 'Mentoria']);
  const links = nav.map(([h, i, l]) => `<a href="${h}" ${current === h ? 'aria-current="page"' : ''}>${l}</a>`).join('');
  const tabs = NAV.map(([h, i, l]) => `<a href="${h}" ${current === h ? 'aria-current="page"' : ''}><span aria-hidden="true">${i}</span>${l}</a>`).join('');
  return layout({
    title, body: `${a11yBar('#conteudo')}
<header class="app-top"><div class="wrap">
  <a class="logo" href="/app"><i>P</i> <span>${esc(brand())}</span></a>
  <nav aria-label="Menu">${links}</nav>
</div></header>
<main id="conteudo" class="app wrap">${body}</main>
<nav class="tabbar" aria-label="Menu">${tabs}</nav>` });
}

module.exports = { esc, paras, brand, waLink, videoEmbed, layout, a11yBar, salesPage, loginPage, appLayout };

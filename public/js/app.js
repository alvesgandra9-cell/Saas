// Recursos de acessibilidade e cronômetro dos exercícios.
(function () {
  const html = document.documentElement;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sem armazenamento */ } }
  };

  // Tamanho da letra e contraste lembrados neste aparelho
  html.dataset.fs = store.get('plena-fs') || '1';
  if (store.get('plena-contrast') === 'alto') html.dataset.contrast = 'alto';
  function refreshButtons() {
    document.querySelectorAll('[data-fs-set]').forEach(b => b.setAttribute('aria-pressed', b.dataset.fsSet === html.dataset.fs));
    document.querySelectorAll('[data-contrast-toggle]').forEach(b => b.setAttribute('aria-pressed', html.dataset.contrast === 'alto'));
  }
  document.addEventListener('click', (e) => {
    const fs = e.target.closest('[data-fs-set]');
    if (fs) { html.dataset.fs = fs.dataset.fsSet; store.set('plena-fs', fs.dataset.fsSet); refreshButtons(); }
    const ct = e.target.closest('[data-contrast-toggle]');
    if (ct) {
      if (html.dataset.contrast === 'alto') { delete html.dataset.contrast; store.set('plena-contrast', ''); }
      else { html.dataset.contrast = 'alto'; store.set('plena-contrast', 'alto'); }
      refreshButtons();
    }
    const sp = e.target.closest('[data-speak]');
    if (sp) speak(sp);
    const tm = e.target.closest('[data-timer]');
    if (tm) startTimer(tm);
  });
  document.addEventListener('DOMContentLoaded', refreshButtons);
  refreshButtons();

  // Ouvir o texto em voz alta (voz do próprio aparelho, em português)
  let speaking = false;
  function voicePT() {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    return vs.find(v => /pt-BR/i.test(v.lang)) || vs.find(v => /^pt/i.test(v.lang));
  }
  function say(text, rate) {
    if (!('speechSynthesis' in window)) return null;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'pt-BR'; u.rate = rate || 0.92;
    const v = voicePT(); if (v) u.voice = v;
    speechSynthesis.speak(u);
    return u;
  }
  function speak(btn) {
    if (!('speechSynthesis' in window)) { alertBox('Seu aparelho não tem leitura em voz alta.'); return; }
    if (speaking) { speechSynthesis.cancel(); speaking = false; btn.setAttribute('aria-pressed', 'false'); btn.querySelector('.lbl') && (btn.querySelector('.lbl').textContent = 'Ouvir'); return; }
    const target = document.querySelector(btn.dataset.speak) || document.querySelector('main');
    const text = target.innerText.replace(/\s+/g, ' ').trim();
    speechSynthesis.cancel();
    // divide em pedaços (alguns aparelhos cortam textos longos)
    const parts = text.match(/[^.!?]+[.!?]*/g) || [text];
    let u;
    parts.forEach(p => { u = say(p); });
    speaking = true; btn.setAttribute('aria-pressed', 'true');
    if (btn.querySelector('.lbl')) btn.querySelector('.lbl').textContent = 'Parar';
    if (u) u.onend = () => { speaking = false; btn.setAttribute('aria-pressed', 'false'); if (btn.querySelector('.lbl')) btn.querySelector('.lbl').textContent = 'Ouvir'; };
  }
  function alertBox(msg) {
    const d = document.createElement('div'); d.className = 'notice'; d.setAttribute('role', 'alert'); d.textContent = msg;
    (document.querySelector('main') || document.body).prepend(d);
  }

  // Cronômetro com contagem falada
  function startTimer(btn) {
    const box = btn.closest('.exercise');
    const out = box.querySelector('.timer');
    let left = Number(btn.dataset.timer);
    if (btn.dataset.running) { clearInterval(Number(btn.dataset.running)); delete btn.dataset.running; btn.textContent = '▶ Começar'; out.textContent = fmt(left); return; }
    say('Vamos começar');
    out.textContent = fmt(left);
    btn.textContent = '■ Parar';
    const id = setInterval(() => {
      left -= 1; out.textContent = fmt(left);
      if (left === 10 && Number(btn.dataset.timer) > 20) say('Faltam dez segundos');
      if (left <= 3 && left > 0) say(String(left), 1);
      if (left <= 0) {
        clearInterval(id); delete btn.dataset.running; btn.textContent = '▶ De novo';
        out.textContent = 'Pronto!'; say('Muito bem. Pode descansar.');
        if (navigator.vibrate) navigator.vibrate(300);
      }
    }, 1000);
    btn.dataset.running = String(id);
  }
  function fmt(s) { s = Math.max(0, s); const m = Math.floor(s / 60); return m ? `${m}:${String(s % 60).padStart(2, '0')}` : `${s}s`; }
})();

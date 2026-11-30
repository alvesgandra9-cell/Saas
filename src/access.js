// Alunos, acessos, links de entrada (sem senha) e envio de e-mail.
const crypto = require('crypto');
const { one, all, run, getSetting } = require('./db');

const BASE_URL = () => (process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, '');
const token = (n = 24) => crypto.randomBytes(n).toString('hex');

function normEmail(e) { return String(e || '').trim().toLowerCase(); }

async function upsertUser({ email, name, phone }) {
  email = normEmail(email);
  if (!email) throw new Error('e-mail vazio');
  let u = await one('SELECT * FROM users WHERE email = ?', email);
  if (!u) {
    await run('INSERT INTO users(email,name,phone) VALUES(?,?,?)', email, name || '', phone || '');
    u = await one('SELECT * FROM users WHERE email = ?', email);
  } else {
    if (name && !u.name) await run('UPDATE users SET name=? WHERE id=?', name, u.id);
    if (phone && !u.phone) await run('UPDATE users SET phone=? WHERE id=?', phone, u.id);
  }
  return await one('SELECT * FROM users WHERE id = ?', u.id);
}

async function grant(userId, accessList, source, transactionId) {
  for (const access of accessList) {
    const ex = await one("SELECT * FROM enrollments WHERE user_id=? AND access=? AND source=? AND IFNULL(transaction_id,'')=IFNULL(?,'')",
      userId, access, source, transactionId || null);
    if (ex) await run(`UPDATE enrollments SET status='ativo', updated_at=datetime('now') WHERE id=?`, ex.id);
    else await run('INSERT INTO enrollments(user_id,access,source,transaction_id) VALUES(?,?,?,?)', userId, access, source, transactionId || null);
  }
}

async function revoke(userId, source, transactionId) {
  if (transactionId) {
    await run(`UPDATE enrollments SET status='cancelado', updated_at=datetime('now') WHERE user_id=? AND source=? AND transaction_id=?`, userId, source, transactionId);
  } else {
    await run(`UPDATE enrollments SET status='cancelado', updated_at=datetime('now') WHERE user_id=? AND source=?`, userId, source);
  }
}

async function accessOf(userId) {
  const rows = await all(`SELECT DISTINCT access FROM enrollments WHERE user_id=? AND status='ativo'`, userId);
  return new Set(rows.map(r => r.access));
}

async function createLoginLink(userId, days = 7) {
  const t = token();
  await run(`INSERT INTO login_tokens(token,user_id,expires_at) VALUES(?,?,datetime('now', ?))`, t, userId, `+${days} days`);
  return `${BASE_URL()}/entrar/${t}`;
}

async function consumeLoginToken(t) {
  const row = await one(`SELECT * FROM login_tokens WHERE token=? AND expires_at > datetime('now')`, t);
  if (!row) return null;
  // O link pode ser usado mais de uma vez dentro da validade:
  // pessoas 50+ costumam abrir o e-mail em mais de um aparelho.
  await run('UPDATE login_tokens SET used = used + 1 WHERE token=?', t);
  return row.user_id;
}

async function createSession(userId, isAdmin = false) {
  const t = token(32);
  await run(`INSERT INTO sessions(token,user_id,is_admin,expires_at) VALUES(?,?,?,datetime('now','+120 days'))`, t, userId, isAdmin ? 1 : 0);
  return t;
}
async function readSession(t) {
  if (!t) return null;
  return await one(`SELECT * FROM sessions WHERE token=? AND expires_at > datetime('now')`, t);
}
async function destroySession(t) { await run('DELETE FROM sessions WHERE token=?', t); }

// ---- E-mail -------------------------------------------------------------
let transporter = null;
function mailer() {
  if (transporter !== null) return transporter;
  if (!process.env.SMTP_HOST) { transporter = false; return false; }
  const nodemailer = require('nodemailer');
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
  });
  return transporter;
}

async function sendAccessEmail(user, link, isWelcome = false) {
  const brand = getSetting('brand_name', 'Método PLENA');
  const first = (user.name || '').split(' ')[0] || 'Olá';
  const subject = isWelcome ? `Seu acesso ao ${brand} chegou` : `Seu link para entrar no ${brand}`;
  const html = `
  <div style="font-family:Arial,sans-serif;font-size:20px;line-height:1.6;color:#2b2a26;max-width:560px">
    <p>${isWelcome ? `Seja muito bem-vinda, ${first}!` : `${first}, aqui está o seu link de entrada.`}</p>
    <p>Para entrar, é só tocar no botão abaixo. <b>Não precisa de senha.</b></p>
    <p style="margin:32px 0"><a href="${link}" style="background:#4d6b4f;color:#fff;padding:18px 28px;border-radius:12px;text-decoration:none;font-size:22px;display:inline-block">Entrar na minha área</a></p>
    <p style="font-size:16px;color:#666">Se o botão não funcionar, copie este endereço no navegador:<br>${link}</p>
    <p style="font-size:16px;color:#666">O link vale por 7 dias. Depois disso, peça um novo na página de entrada.</p>
  </div>`;
  const t = mailer();
  if (!t) {
    console.log(`\n[E-MAIL NÃO CONFIGURADO] Para: ${user.email}\nAssunto: ${subject}\nLink: ${link}\n`);
    return false;
  }
  await t.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to: user.email, subject, html });
  return true;
}

module.exports = {
  BASE_URL, token, normEmail, upsertUser, grant, revoke, accessOf,
  createLoginLink, consumeLoginToken, createSession, readSession, destroySession, sendAccessEmail
};

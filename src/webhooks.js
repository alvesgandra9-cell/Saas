// Recebe as notificações de venda da Hotmart e da Eduzz e libera/retira o acesso.
const crypto = require('crypto');
const express = require('express');
const { one, all, run } = require('./db');
const A = require('./access');

const router = express.Router();
// Guardamos o corpo "cru" para conferir a assinatura da Eduzz.
router.use(express.raw({ type: '*/*', limit: '2mb' }));

function parseBody(req) {
  const raw = req.body ? req.body.toString('utf8') : '';
  try { return { raw, data: JSON.parse(raw) }; } catch { /* não é JSON */ }
  return { raw, data: Object.fromEntries(new URLSearchParams(raw)) }; // formato antigo (form)
}

async function logEvent({ source, key, event, email, productId, result, raw }) {
  try {
    await run(`INSERT INTO webhook_events(source,event_key,event_name,email,product_id,result,payload) VALUES(?,?,?,?,?,?,?)`,
      source, key, event, email, String(productId || ''), result, raw.slice(0, 20000));
    return true;
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) return false; // evento repetido
    throw e;
  }
}

// Descobre quais acessos um produto da plataforma libera.
async function accessForProduct(source, productIds) {
  const col = source === 'hotmart' ? 'hotmart_ids' : 'eduzz_ids';
  const products = await all('SELECT * FROM products');
  const anyMapped = products.some(p => String(p[col] || '').trim());
  const ids = productIds.map(String).filter(Boolean);
  const grants = new Set();
  for (const p of products) {
    const mapped = String(p[col] || '').split(',').map(s => s.trim()).filter(Boolean);
    if (ids.some(id => mapped.includes(id))) p.grants.split(',').forEach(g => grants.add(g.trim()));
  }
  // Se ainda não configurou nenhum ID, qualquer venda libera o curso (ajuda no primeiro teste).
  if (!anyMapped && grants.size === 0) grants.add('curso');
  return [...grants];
}

async function approve(source, { email, name, phone, productIds, transaction }) {
  const access = await accessForProduct(source, productIds);
  if (!access.length) return `produto ${productIds.join(',')} não está ligado a nenhum acesso (configure em Produtos)`;
  const user = await A.upsertUser({ email, name, phone });
  const isNew = !await one("SELECT 1 FROM enrollments WHERE user_id=? AND status='ativo'", user.id);
  await A.grant(user.id, access, source, transaction);
  const link = await A.createLoginLink(user.id);
  try { await A.sendAccessEmail(user, link, isNew); } catch (e) { console.error('Falha ao enviar e-mail:', e.message); }
  return `acesso liberado: ${access.join(' + ')}`;
}

async function cancel(source, { email, transaction }) {
  const user = await one('SELECT * FROM users WHERE email=?', A.normEmail(email));
  if (!user) return 'aluno não encontrado';
  await A.revoke(user.id, source, transaction);
  return 'acesso removido';
}

// ---------------- HOTMART ----------------
const HOTMART_OK = ['PURCHASE_APPROVED', 'PURCHASE_COMPLETE', 'approved', 'completed'];
const HOTMART_CANCEL = ['PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK', 'PURCHASE_CANCELED', 'SUBSCRIPTION_CANCELLATION',
  'refunded', 'chargeback', 'canceled', 'cancelled'];

router.post('/hotmart', async (req, res) => {
  const { raw, data } = parseBody(req);
  const expected = process.env.HOTMART_HOTTOK;
  const got = req.get('X-HOTMART-HOTTOK') || data.hottok;
  if (expected && got !== expected) {
    await logEvent({ source: 'hotmart', key: null, event: data.event || data.status, email: '', result: 'RECUSADO: hottok inválido', raw });
    return res.status(401).json({ ok: false, error: 'hottok inválido' });
  }

  let event, email, name, phone, productIds, transaction;
  if (data.version || data.data) { // versão 2.0.0
    const d = data.data || {};
    event = data.event;
    const person = d.buyer || d.subscriber || {};
    email = person.email; name = person.name; phone = person.checkout_phone || person.phone;
    productIds = [d.product?.id, d.product?.ucode];
    transaction = d.purchase?.transaction || d.subscription?.subscriber?.code;
  } else { // versão 1 (formulário)
    event = data.status; email = data.email; name = [data.first_name, data.last_name].filter(Boolean).join(' ') || data.name;
    phone = data.phone_checkout_number; productIds = [data.prod]; transaction = data.transaction;
  }
  const key = `hotmart:${data.id || ''}:${event}:${transaction || ''}`;

  let result = 'ignorado (evento sem ação)';
  try {
    if (!email) result = 'ignorado (sem e-mail)';
    else if (HOTMART_OK.includes(event)) result = await approve('hotmart', { email, name, phone, productIds, transaction });
    else if (HOTMART_CANCEL.includes(event)) result = await cancel('hotmart', { email, transaction });
  } catch (e) { result = 'ERRO: ' + e.message; }

  if (!await logEvent({ source: 'hotmart', key, event, email, productId: productIds.filter(Boolean).join(','), result, raw })) {
    return res.json({ ok: true, duplicate: true });
  }
  if (!expected) console.warn('[aviso] HOTMART_HOTTOK não configurado: qualquer pessoa pode chamar este webhook.');
  res.json({ ok: true, result });
});

// ---------------- EDUZZ ----------------
const EDUZZ_OK = ['myeduzz.invoice_paid'];
const EDUZZ_CANCEL = ['myeduzz.invoice_refunded', 'myeduzz.invoice_chargeback', 'myeduzz.invoice_canceled', 'myeduzz.contract_canceled'];

function eduzzSignatureOk(req, raw, data) {
  const secret = process.env.EDUZZ_SECRET;       // chave de acesso do Developer Hub (assinatura x-signature)
  const origin = process.env.EDUZZ_ORIGIN_SECRET; // ou a "chave de origem"
  if (!secret && !origin) return true;
  const sig = req.get('x-signature');
  if (secret && sig) {
    const mac = crypto.createHmac('sha256', secret).update(raw);
    const hex = mac.digest('hex');
    if (sig === hex || sig === Buffer.from(hex, 'hex').toString('base64')) return true;
  }
  const sentOrigin = data?.data?.producer?.originSecret || data?.origin || data?.api_key;
  if (origin && sentOrigin === origin) return true;
  return false;
}

router.post('/eduzz', async (req, res) => {
  const { raw, data } = parseBody(req);
  if (!eduzzSignatureOk(req, raw, data)) {
    await logEvent({ source: 'eduzz', key: null, event: data.event || data.trans_status, email: '', result: 'RECUSADO: assinatura inválida', raw });
    return res.status(401).json({ ok: false, error: 'assinatura inválida' });
  }

  let event, email, name, phone, productIds, transaction, kind = 'ignore';
  if (data.event) { // webhook novo (Developer Hub)
    const d = data.data || {};
    event = data.event;
    email = d.buyer?.email || d.customer?.email; name = d.buyer?.name || d.customer?.name;
    phone = d.buyer?.cellphone || d.buyer?.phone;
    productIds = (d.items || []).map(i => i.productId).concat(d.product?.id ? [d.product.id] : []);
    transaction = String(d.id || '');
    if (EDUZZ_OK.includes(event)) kind = 'ok'; else if (EDUZZ_CANCEL.includes(event)) kind = 'cancel';
  } else { // webhook antigo (form): trans_status 3 = paga, 4 = cancelada, 7 = reembolsada
    event = `trans_status_${data.trans_status}`;
    email = data.cus_email; name = data.cus_name; phone = data.cus_cel || data.cus_tel;
    productIds = [data.product_cod]; transaction = data.trans_cod;
    if (String(data.trans_status) === '3') kind = 'ok';
    else if (['4', '7'].includes(String(data.trans_status))) kind = 'cancel';
  }
  const key = `eduzz:${data.id || ''}:${event}:${transaction || ''}`;

  let result = 'ignorado (evento sem ação)';
  try {
    if (!email) result = 'ignorado (sem e-mail)';
    else if (kind === 'ok') result = await approve('eduzz', { email, name, phone, productIds, transaction });
    else if (kind === 'cancel') result = await cancel('eduzz', { email, transaction });
  } catch (e) { result = 'ERRO: ' + e.message; }

  if (!await logEvent({ source: 'eduzz', key, event, email, productId: (productIds || []).filter(Boolean).join(','), result, raw })) {
    return res.json({ ok: true, duplicate: true });
  }
  res.json({ ok: true, result });
});

module.exports = router;

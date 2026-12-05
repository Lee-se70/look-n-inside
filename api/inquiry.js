/**
 * POST /api/inquiry
 * Look n Inside 문의 폼 → Supabase `inquiries` 테이블 저장
 *
 * 필요한 환경변수 (Vercel → Project → Settings → Environment Variables)
 *   SUPABASE_URL       예: https://xxxxxxxxxxxx.supabase.co
 *   SUPABASE_ANON_KEY  Supabase anon public key
 *
 * 두 값이 없으면 503 / { ok:false, code:"not_configured" } 를 돌려주고,
 * 브라우저는 mailto: 대체 동작으로 넘어간다. (사이트는 그대로 동작)
 */

'use strict';

var ALLOWED_TYPES = ['lecture', 'consulting', 'certification', 'kit', 'etc'];
var LIMITS = { name: 40, organization: 80, contact: 100, message: 2000 };

function clean(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, max);
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, code: 'method_not_allowed' });
    return;
  }

  var body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch (err) {
      res.status(400).json({ ok: false, code: 'invalid', message: '요청 형식이 올바르지 않습니다.' });
      return;
    }
  }
  if (!body || typeof body !== 'object') {
    res.status(400).json({ ok: false, code: 'invalid', message: '요청 내용이 비어 있습니다.' });
    return;
  }

  // honeypot — hidden field that people never fill
  if (clean(body.website, 50)) {
    res.status(200).json({ ok: true });
    return;
  }

  var name = clean(body.name, LIMITS.name);
  var organization = clean(body.organization, LIMITS.organization);
  var contact = clean(body.contact, LIMITS.contact);
  var message = clean(body.message, LIMITS.message);
  var inquiryType = clean(body.inquiry_type, 20);

  if (!name || !contact || !message) {
    res.status(422).json({ ok: false, code: 'invalid', message: '이름, 연락처, 문의 내용은 필수입니다.' });
    return;
  }
  if (message.length < 5) {
    res.status(422).json({ ok: false, code: 'invalid', message: '문의 내용을 조금 더 적어 주세요.' });
    return;
  }
  if (ALLOWED_TYPES.indexOf(inquiryType) === -1) {
    inquiryType = 'etc';
  }

  var supabaseUrl = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
  var supabaseKey = process.env.SUPABASE_ANON_KEY || '';

  if (!supabaseUrl || !supabaseKey) {
    res.status(503).json({
      ok: false,
      code: 'not_configured',
      message: '문의 저장소가 아직 연결되지 않았습니다.'
    });
    return;
  }

  var row = {
    name: name,
    organization: organization || null,
    contact: contact,
    inquiry_type: inquiryType,
    message: message,
    source: clean(body.source, 40) || 'look-n-inside',
    user_agent: clean(req.headers['user-agent'], 300) || null
  };

  try {
    var upstream = await fetch(supabaseUrl + '/rest/v1/inquiries', {
      method: 'POST',
      headers: {
        apikey: supabaseKey,
        Authorization: 'Bearer ' + supabaseKey,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal'
      },
      body: JSON.stringify(row)
    });

    if (!upstream.ok) {
      var detail = '';
      try {
        detail = await upstream.text();
      } catch (err) {
        detail = '';
      }
      console.error('[inquiry] supabase error', upstream.status, detail.slice(0, 500));
      res.status(502).json({
        ok: false,
        code: 'upstream_error',
        message: '문의를 저장하지 못했습니다.'
      });
      return;
    }

    res.status(200).json({ ok: true });
  } catch (err) {
    console.error('[inquiry] request failed', err && err.message);
    res.status(502).json({
      ok: false,
      code: 'upstream_error',
      message: '문의를 저장하지 못했습니다.'
    });
  }
};

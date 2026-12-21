import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ADMIN_EMAIL = 'maxamednuurxaaji31@gmail.com';
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts = { keys: {}, expiresAt: 0 };
let lastNotifyAttempt = null;
const notifyRateMap = new Map();

function loadFirebaseProjectId() {
  const fromEnv = cleanEnvValue(process.env.FIREBASE_PROJECT_ID);
  if (fromEnv) return fromEnv;
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(process.cwd(), '..', '..', 'firebase-applet-config.json'),
  ];
  for (const filePath of candidates) {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (typeof parsed.projectId === 'string' && parsed.projectId.trim()) {
        return parsed.projectId.trim();
      }
    } catch {
      // Try next candidate
    }
  }
  return '';
}

function cleanEnvValue(raw) {
  return String(raw || '')
    .trim()
    .replace(/^(['"])(.*)\1$/, '$2')
    .trim();
}

function getTelegramEnv(event) {
  const reqHost = event?.headers?.host || '';
  const proto = event?.headers?.['x-forwarded-proto'] || 'https';
  const inferredUrl =
    reqHost && !reqHost.includes('localhost') && !reqHost.includes('127.0.0.1')
      ? `${proto}://${reqHost}`
      : '';

  return {
    token: cleanEnvValue(process.env.TELEGRAM_BOT_TOKEN),
    chatId: cleanEnvValue(process.env.TELEGRAM_CHAT_ID),
    appUrl:
      cleanEnvValue(process.env.APP_URL) ||
      cleanEnvValue(process.env.URL) ||
      inferredUrl,
  };
}

function recordNotifyAttempt(ok, reason, source) {
  lastNotifyAttempt = {
    at: new Date().toISOString(),
    ok,
    reason,
    source,
  };
}

function jsonResponse(statusCode, payload) {
  return {
    statusCode,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
    body: JSON.stringify(payload),
  };
}

function base64UrlToBuffer(segment) {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

async function getGooglePublicCerts(forceRefresh = false) {
  if (
    !forceRefresh &&
    Date.now() < cachedCerts.expiresAt &&
    Object.keys(cachedCerts.keys).length > 0
  ) {
    return cachedCerts.keys;
  }
  const resp = await fetch(GOOGLE_CERTS_URL, {
    signal: AbortSignal.timeout(8000),
  });
  if (!resp.ok) {
    throw new Error('Unable to fetch Firebase verification certificates.');
  }
  const keys = await resp.json();
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.min(Number(maxAgeMatch[1]), 21600) : 3600;
  cachedCerts = { keys, expiresAt: Date.now() + maxAgeSec * 1000 };
  return keys;
}

async function verifyAdminBearerToken(headers) {
  const projectId = loadFirebaseProjectId();
  if (!projectId) return null;
  const authHeader = headers?.authorization || headers?.Authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 4096) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const headerJson = JSON.parse(base64UrlToBuffer(parts[0]).toString('utf8'));
    if (headerJson.alg !== 'RS256' || typeof headerJson.kid !== 'string') {
      return null;
    }

    let certs = await getGooglePublicCerts();
    let certPem = certs[headerJson.kid];
    if (!certPem) {
      certs = await getGooglePublicCerts(true);
      certPem = certs[headerJson.kid];
    }
    if (!certPem) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    if (!verifier.verify(certPem, base64UrlToBuffer(parts[2]))) {
      return null;
    }

    const payload = JSON.parse(base64UrlToBuffer(parts[1]).toString('utf8'));
    const nowSec = Math.floor(Date.now() / 1000);
    const expectedIss = `https://securetoken.google.com/${projectId}`;

    if (
      payload.aud !== projectId ||
      payload.iss !== expectedIss ||
      typeof payload.sub !== 'string' ||
      payload.sub.length === 0 ||
      typeof payload.exp !== 'number' ||
      payload.exp <= nowSec ||
      typeof payload.iat !== 'number' ||
      payload.iat > nowSec + 300
    ) {
      return null;
    }

    const email = typeof payload.email === 'string' ? payload.email.toLowerCase() : '';
    if (payload.email_verified !== true || email !== ADMIN_EMAIL.toLowerCase()) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function clampText(value, maxLen) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function stripHtmlTags(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
}

function getSafePublicHttpsUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed || trimmed.length > 500) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      host.endsWith('.local')
    ) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function buildSafeWhatsAppUrl(rawPhone) {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length < 6) return null;
  const normalized = digits.startsWith('0') ? `252${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

function checkNotifyRateLimit(ip) {
  const now = Date.now();
  if (notifyRateMap.size > 500) {
    for (const [k, v] of notifyRateMap.entries()) {
      if (v.resetAt <= now) notifyRateMap.delete(k);
    }
  }
  const windowMs = 5 * 60 * 1000;
  const maxRequests = 30;
  const entry = notifyRateMap.get(ip);
  if (!entry || entry.resetAt <= now) {
    notifyRateMap.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

async function callTelegramApi(token, method, body) {
  const url = `https://api.telegram.org/bot${encodeURIComponent(token)}/${method}`;
  const resp = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  return resp.json();
}

function translateTelegramError(code, description) {
  const desc = String(description || '').toLowerCase();
  if (code === 401 || desc.includes('unauthorized')) {
    return 'Token-ka Telegram Bot-ka (TELEGRAM_BOT_TOKEN) ma saxna ama waa la tirtiray.';
  }
  if (code === 409 || desc.includes('conflict')) {
    return 'Waxaa jira iska hor imaad (409 Conflict): hubi in aan bot-kan lagu isticmaalayn meel kale oo polling (getUpdates) wadda.';
  }
  if (desc.includes('chat not found')) {
    return 'Chat ID-ga lama helin. Marka hore bot-ka u dir /start ama ku dar channel-ka adigoo ka dhigaya Admin.';
  }
  if (desc.includes('bot was blocked')) {
    return 'Bot-ka waa la xannibay. Fadlan dib u fur oo riix Start Telegram dhexdiisa.';
  }
  if (desc.includes('not enough rights') || desc.includes('need administrator')) {
    return 'Bot-ku uma laha awood uu farriin ugu diro channel-ka. Fadlan ka dhig Administrator.';
  }
  return description
    ? `Telegram ayaa diiday codsiga: ${description}`
    : 'Xiriirka Telegram wuu fashilmay. Fadlan mar kale isku day.';
}

async function sendTelegramMessageWithFallback(token, chatId, htmlText, replyMarkup) {
  const safeHtml = htmlText.slice(0, 3900);

  let resp = await callTelegramApi(token, 'sendMessage', {
    chat_id: chatId,
    text: safeHtml,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
  if (resp.ok) return resp;

  if (replyMarkup) {
    resp = await callTelegramApi(token, 'sendMessage', {
      chat_id: chatId,
      text: safeHtml,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    });
    if (resp.ok) return resp;
  }

  return callTelegramApi(token, 'sendMessage', {
    chat_id: chatId,
    text: stripHtmlTags(safeHtml).slice(0, 3900),
    disable_web_page_preview: true,
  });
}

async function sendApplicationAlertToTelegram(env, payload) {
  const header = payload.isTest
    ? '🧪 <b>TIJAABO: CODSI SHAQO CUSUB (Diwaanka)</b>'
    : '📥 <b>CODSI SHAQO CUSUB (Diwaanka)</b>';

  const lines = [
    header,
    '',
    `💼 <b>Shaqada:</b> ${escapeHtml(payload.jobTitle)}`,
    payload.companyName ? `🏢 <b>Shirkadda:</b> ${escapeHtml(payload.companyName)}` : '',
    `👤 <b>Magaca:</b> ${escapeHtml(payload.fullName)}`,
    payload.applicantLocation
      ? `📍 <b>Goobta:</b> ${escapeHtml(payload.applicantLocation)}`
      : '',
    `📞 <b>Taleefanka:</b> ${escapeHtml(payload.phone)}`,
    `💬 <b>WhatsApp:</b> ${escapeHtml(payload.whatsapp || payload.phone)}`,
    payload.email ? `✉️ <b>Iimaylka:</b> ${escapeHtml(payload.email)}` : '',
    payload.coverNote
      ? `\n📝 <b>Faahfaahin:</b>\n${escapeHtml(payload.coverNote)}`
      : '',
  ].filter(Boolean);

  const buttons = [];
  const waUrl = buildSafeWhatsAppUrl(payload.whatsapp || payload.phone);
  if (waUrl) buttons.push({ text: '💬 Fur WhatsApp', url: waUrl });
  const safeAppUrl = getSafePublicHttpsUrl(env.appUrl);
  if (safeAppUrl) buttons.push({ text: '📋 Fur Maamulka', url: safeAppUrl });

  if (!env.chatId) {
    return { ok: false, error_code: 400, description: 'chat_id_missing' };
  }

  return sendTelegramMessageWithFallback(
    env.token,
    env.chatId,
    lines.join('\n'),
    buttons.length > 0 ? { inline_keyboard: [buttons] } : undefined
  );
}

function parseBody(event) {
  if (!event.body) return {};
  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64').toString('utf8')
      : event.body;
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

export async function handler(event) {
  const method = (event.httpMethod || 'GET').toUpperCase();
  const action =
    (event.path || '')
      .replace(/^\/api\/telegram/, '')
      .replace(/^\/\.netlify\/functions\/telegram/, '')
      .replace(/\/+$/, '') || '/';

  const env = getTelegramEnv(event);

  if (method === 'GET' && action === '/status') {
    const admin = await verifyAdminBearerToken(event.headers);
    if (!admin) {
      return jsonResponse(401, {
        ok: false,
        error: 'Ogolaansho maamul ayaa loo baahan yahay.',
      });
    }

    const tokenConfigured = env.token.length > 10;
    const chatConfigured = env.chatId.length > 0;
    const configured = tokenConfigured && chatConfigured;

    let botUsername = null;
    let botError = null;
    if (tokenConfigured) {
      try {
        const me = await callTelegramApi(env.token, 'getMe');
        if (me.ok && me.result) {
          botUsername = me.result.username || me.result.first_name || null;
        } else {
          botError = translateTelegramError(me.error_code, me.description);
        }
      } catch {
        botError = 'Lama xiriiri karin server-ka Telegram hadda.';
      }
    }

    return jsonResponse(200, {
      ok: true,
      configured,
      tokenConfigured,
      chatConfigured,
      botUsername,
      botError,
      lastNotifyAttempt,
    });
  }

  if (method === 'POST' && action === '/test') {
    const admin = await verifyAdminBearerToken(event.headers);
    if (!admin) {
      return jsonResponse(401, {
        ok: false,
        error: 'Ogolaansho maamul ayaa loo baahan yahay.',
      });
    }
    if (!env.token) {
      return jsonResponse(400, {
        ok: false,
        error: 'TELEGRAM_BOT_TOKEN lama gelin Netlify Environment variables.',
      });
    }
    if (!env.chatId) {
      return jsonResponse(400, {
        ok: false,
        error: 'TELEGRAM_CHAT_ID lama gelin Netlify Environment variables.',
      });
    }
    try {
      const me = await callTelegramApi(env.token, 'getMe');
      if (!me.ok) {
        return jsonResponse(400, {
          ok: false,
          error: translateTelegramError(me.error_code, me.description),
        });
      }
      const text = [
        '✅ <b>Tijaabada Xiriirka Shaqadoon</b>',
        '',
        'Telegram Bot-kaagu si guul leh ayuu ugu xiran yahay website-ka <b>Shaqadoon</b> iyadoo aan lahayn wax iska hor imaad ama qalad ah.',
      ].join('\n');
      const sent = await callTelegramApi(env.token, 'sendMessage', {
        chat_id: env.chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      });
      if (!sent.ok) {
        return jsonResponse(400, {
          ok: false,
          error: translateTelegramError(sent.error_code, sent.description),
        });
      }
      return jsonResponse(200, {
        ok: true,
        botUsername: me.result?.username || null,
        message: 'Farriinta tijaabada si guul leh ayaa loogu diray Telegram!',
      });
    } catch {
      return jsonResponse(502, {
        ok: false,
        error: 'Qalad shabakadeed ayaa dhacay intii Telegram lala xiriirayay.',
      });
    }
  }

  if (method === 'POST' && action === '/test-application') {
    const admin = await verifyAdminBearerToken(event.headers);
    if (!admin) {
      return jsonResponse(401, {
        ok: false,
        error: 'Ogolaansho maamul ayaa loo baahan yahay.',
      });
    }
    if (!env.token) {
      return jsonResponse(400, {
        ok: false,
        error: 'TELEGRAM_BOT_TOKEN lama gelin Netlify Environment variables.',
      });
    }
    if (!env.chatId) {
      recordNotifyAttempt(false, 'TELEGRAM_CHAT_ID lama gelin.', 'test');
      return jsonResponse(400, {
        ok: false,
        error: 'TELEGRAM_CHAT_ID lama gelin Netlify Environment variables.',
      });
    }
    try {
      const sent = await sendApplicationAlertToTelegram(env, {
        jobTitle: 'Tijaabo — Shaqaale Xafiis',
        companyName: 'Shaqadoon',
        fullName: 'Magaca Tijaabada',
        applicantLocation: 'Muqdisho',
        phone: '+252 61 500 0000',
        whatsapp: '+252 61 500 0000',
        email: '',
        coverNote:
          'Tani waa farriin tijaabo ah oo xaqiijinaysa in dalabaadka shaqada si toos ah ugu soo dhacayaan Telegram-kaaga.',
        isTest: true,
      });
      if (!sent.ok) {
        const msg = translateTelegramError(sent.error_code, sent.description);
        recordNotifyAttempt(false, msg, 'test');
        return jsonResponse(400, { ok: false, error: msg });
      }
      recordNotifyAttempt(true, 'Tijaabada codsiga si guul leh ayaa loo diray.', 'test');
      return jsonResponse(200, {
        ok: true,
        message: 'Tijaabada ogeysiiska codsiga shaqada si guul leh ayaa loogu diray Telegram!',
      });
    } catch {
      recordNotifyAttempt(false, 'Qalad shabakadeed intii Telegram lala xiriirayay.', 'test');
      return jsonResponse(502, {
        ok: false,
        error: 'Qalad shabakadeed ayaa dhacay intii tijaabada codsiga la dirayay.',
      });
    }
  }

  if (method === 'POST' && action === '/publish-job') {
    const admin = await verifyAdminBearerToken(event.headers);
    if (!admin) {
      return jsonResponse(401, {
        ok: false,
        error: 'Ogolaansho maamul ayaa loo baahan yahay.',
      });
    }
    if (!env.token || !env.chatId) {
      return jsonResponse(400, {
        ok: false,
        error:
          'Marka hore ku dar TELEGRAM_BOT_TOKEN iyo TELEGRAM_CHAT_ID gudaha Netlify Environment variables.',
      });
    }
    const targetChat = env.chatId;
    const body = parseBody(event);
    const title = clampText(body.title, 140);
    const companyName = clampText(body.companyName, 140);
    const category = clampText(body.category, 80);
    const city = clampText(body.city, 80);
    const employmentType = clampText(body.employmentType, 40);
    const summary = clampText(body.summary, 600);
    const rawImageUrl = clampText(body.imageUrl, 500);

    if (title.length < 2 || companyName.length < 2) {
      return jsonResponse(400, { ok: false, error: 'Xogta shaqadu ma dhameystirna.' });
    }

    const captionLines = [
      `📢 <b>SHAQO CUSUB: ${escapeHtml(title)}</b>`,
      '',
      `🏢 <b>Shirkadda:</b> ${escapeHtml(companyName)}`,
      category ? `📂 <b>Qaybta:</b> ${escapeHtml(category)}` : '',
      city ? `📍 <b>Goobta:</b> ${escapeHtml(city)}` : '',
      employmentType ? `🕒 <b>Nooca:</b> ${escapeHtml(employmentType)}` : '',
      summary ? `\n${escapeHtml(summary)}` : '',
    ].filter((line, idx, arr) => line !== '' || arr[idx - 1] !== '');

    const text = captionLines.join('\n').slice(0, 1000);
    const safeAppUrl = getSafePublicHttpsUrl(env.appUrl);
    const replyMarkup = safeAppUrl
      ? { inline_keyboard: [[{ text: '📝 Ka Codso Shaqadoon', url: safeAppUrl }]] }
      : undefined;

    try {
      const safePhotoUrl = getSafePublicHttpsUrl(rawImageUrl);
      if (safePhotoUrl) {
        const photoRes = await callTelegramApi(env.token, 'sendPhoto', {
          chat_id: targetChat,
          photo: safePhotoUrl,
          caption: text,
          parse_mode: 'HTML',
          ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
        });
        if (photoRes.ok) {
          return jsonResponse(200, {
            ok: true,
            message: 'Shaqada sawirkeeda si guul leh ayaa loogu diray Telegram.',
          });
        }
      }
      const msgRes = await sendTelegramMessageWithFallback(
        env.token,
        targetChat,
        text,
        replyMarkup
      );
      if (!msgRes.ok) {
        return jsonResponse(400, {
          ok: false,
          error: translateTelegramError(msgRes.error_code, msgRes.description),
        });
      }
      return jsonResponse(200, {
        ok: true,
        message: 'Shaqada si guul leh ayaa loogu diray Telegram.',
      });
    } catch {
      return jsonResponse(502, {
        ok: false,
        error: 'Lama diri karin farriinta Telegram hadda.',
      });
    }
  }

  if (method === 'POST' && action === '/notify-application') {
    const clientIp =
      event.headers?.['x-nf-client-connection-ip'] ||
      event.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
      'unknown';
    if (!checkNotifyRateLimit(clientIp)) {
      return jsonResponse(429, {
        ok: false,
        error: 'Codsiyo badan oo isku xiga. Fadlan sug wax yar.',
      });
    }

    if (!env.token || !env.chatId) {
      recordNotifyAttempt(
        false,
        !env.token ? 'TELEGRAM_BOT_TOKEN lama gelin.' : 'TELEGRAM_CHAT_ID lama gelin.',
        'application'
      );
      return jsonResponse(200, { ok: false, configured: false });
    }

    const body = parseBody(event);
    const jobTitle = clampText(body.jobTitle, 140);
    const companyName = clampText(body.companyName, 140);
    const fullName = clampText(body.fullName, 120);
    const applicantLocation = clampText(body.applicantLocation, 100);
    const phone = clampText(body.phone, 32);
    const whatsapp = clampText(body.whatsapp, 32);
    const email = clampText(body.email, 160);
    const coverNote = clampText(body.coverNote, 700);

    if (fullName.length < 2 || jobTitle.length < 2 || phone.length < 5) {
      recordNotifyAttempt(false, 'Xogta foomka codsiga ma buuxsana.', 'application');
      return jsonResponse(400, { ok: false, error: 'Xogta codsiga ma saxna.' });
    }

    try {
      const sent = await sendApplicationAlertToTelegram(env, {
        jobTitle,
        companyName,
        fullName,
        applicantLocation,
        phone,
        whatsapp,
        email,
        coverNote,
      });
      if (sent.ok) {
        recordNotifyAttempt(true, 'Dalabka shaqada si guul leh ayaa loo diray.', 'application');
        return jsonResponse(200, { ok: true, configured: true });
      }
      const msg = translateTelegramError(sent.error_code, sent.description);
      recordNotifyAttempt(false, msg, 'application');
      return jsonResponse(200, { ok: false, configured: true, error: msg });
    } catch {
      recordNotifyAttempt(false, 'Qalad shabakadeed intii dalabka la dirayay.', 'application');
      return jsonResponse(200, { ok: false, configured: true });
    }
  }

  return jsonResponse(404, { ok: false, error: 'Route not found.' });
}

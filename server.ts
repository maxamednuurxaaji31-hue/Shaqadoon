import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ADMIN_EMAIL = 'maxamednuurxaaji31@gmail.com';
const PORT = Number(process.env.PORT || 3000);
const NODE_ENV = process.env.NODE_ENV || 'development';

interface FirebaseConfigFile {
  projectId: string;
}

function loadFirebaseProjectId(): string {
  try {
    const raw = fs.readFileSync(
      path.resolve(__dirname, 'firebase-applet-config.json'),
      'utf8'
    );
    const parsed = JSON.parse(raw) as Partial<FirebaseConfigFile>;
    return typeof parsed.projectId === 'string' ? parsed.projectId.trim() : '';
  } catch {
    return '';
  }
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';

let cachedCerts: { keys: Record<string, string>; expiresAt: number } = {
  keys: {},
  expiresAt: 0,
};

async function getGooglePublicCerts(
  forceRefresh = false
): Promise<Record<string, string>> {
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
  const keys = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Math.min(Number(maxAgeMatch[1]), 21600) : 3600;
  cachedCerts = {
    keys,
    expiresAt: Date.now() + maxAgeSec * 1000,
  };
  return keys;
}

function base64UrlToBuffer(segment: string): Buffer {
  const padded = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

interface VerifiedTokenPayload {
  email?: string;
  email_verified?: boolean;
  sub?: string;
  aud?: string;
  iss?: string;
  exp?: number;
  iat?: number;
}

async function verifyAdminBearerToken(req: Request): Promise<VerifiedTokenPayload | null> {
  if (!FIREBASE_PROJECT_ID) return null;
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token || token.length > 4096) return null;

  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const headerJson = JSON.parse(
      base64UrlToBuffer(parts[0]).toString('utf8')
    ) as { alg?: string; kid?: string };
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
    const signatureValid = verifier.verify(certPem, base64UrlToBuffer(parts[2]));
    if (!signatureValid) return null;

    const payload = JSON.parse(
      base64UrlToBuffer(parts[1]).toString('utf8')
    ) as VerifiedTokenPayload;
    const nowSec = Math.floor(Date.now() / 1000);
    const expectedIss = `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`;

    if (
      payload.aud !== FIREBASE_PROJECT_ID ||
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

function cleanEnvValue(raw?: string): string {
  return (raw || '').trim().replace(/^(['"])(.*)\1$/, '$2').trim();
}

function getTelegramEnv() {
  return {
    token: cleanEnvValue(process.env.TELEGRAM_BOT_TOKEN),
    adminChatId: cleanEnvValue(process.env.TELEGRAM_ADMIN_CHAT_ID),
    channelId: cleanEnvValue(process.env.TELEGRAM_CHANNEL_ID),
    webhookSecret: cleanEnvValue(process.env.TELEGRAM_WEBHOOK_SECRET),
    appUrl: cleanEnvValue(process.env.APP_URL),
  };
}

function resolveApplicationChatId(env: ReturnType<typeof getTelegramEnv>): {
  chatId: string;
  source: 'admin' | 'private_channel_fallback' | 'none';
} {
  if (env.adminChatId) {
    return { chatId: env.adminChatId, source: 'admin' };
  }
  // Safe fallback ONLY when TELEGRAM_CHANNEL_ID is a private numeric user chat ID (never a public @channel or -100 group/channel)
  if (/^\d{5,20}$/.test(env.channelId)) {
    return { chatId: env.channelId, source: 'private_channel_fallback' };
  }
  return { chatId: '', source: 'none' };
}

interface LastNotifyStatus {
  at: string;
  ok: boolean;
  reason: string;
  source: 'application' | 'test';
}

let lastNotifyAttempt: LastNotifyStatus | null = null;

function recordNotifyAttempt(
  ok: boolean,
  reason: string,
  source: 'application' | 'test'
): void {
  lastNotifyAttempt = {
    at: new Date().toISOString(),
    ok,
    reason,
    source,
  };
}

function clampText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function getSafePublicHttpsUrl(raw: string): string | null {
  const trimmed = raw.trim();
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

function buildSafeWhatsAppUrl(rawPhone: string): string | null {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 6) return null;
  const normalized = digits.startsWith('0') ? `252${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

interface TelegramApiResponse<T = unknown> {
  ok: boolean;
  result?: T;
  description?: string;
  error_code?: number;
}

async function callTelegramApi<T = unknown>(
  token: string,
  method: string,
  body?: Record<string, unknown>
): Promise<TelegramApiResponse<T>> {
  const url = `https://api.telegram.org/bot${encodeURIComponent(token)}/${method}`;
  const resp = await fetch(url, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10000),
  });
  const data = (await resp.json()) as TelegramApiResponse<T>;
  return data;
}

function stripHtmlTags(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&');
}

async function sendTelegramMessageWithFallback(
  token: string,
  chatId: string,
  htmlText: string,
  replyMarkup?: { inline_keyboard: { text: string; url: string }[][] }
): Promise<TelegramApiResponse> {
  const safeHtml = htmlText.slice(0, 3900);

  // 1) Try full HTML + inline buttons
  let resp = await callTelegramApi(token, 'sendMessage', {
    chat_id: chatId,
    text: safeHtml,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
  });
  if (resp.ok) return resp;

  console.warn(
    `Telegram sendMessage attempt 1 failed (code=${resp.error_code ?? 'unknown'}): ${resp.description ?? 'no description'}`
  );

  // 2) If inline buttons were included, retry HTML without reply_markup
  if (replyMarkup) {
    resp = await callTelegramApi(token, 'sendMessage', {
      chat_id: chatId,
      text: safeHtml,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    });
    if (resp.ok) return resp;
    console.warn(
      `Telegram sendMessage attempt 2 (no buttons) failed (code=${resp.error_code ?? 'unknown'}): ${resp.description ?? 'no description'}`
    );
  }

  // 3) Final fallback: plain text without HTML parse_mode or buttons
  const plainResp = await callTelegramApi(token, 'sendMessage', {
    chat_id: chatId,
    text: stripHtmlTags(safeHtml).slice(0, 3900),
    disable_web_page_preview: true,
  });
  if (!plainResp.ok) {
    console.warn(
      `Telegram sendMessage attempt 3 (plain) failed (code=${plainResp.error_code ?? 'unknown'}): ${plainResp.description ?? 'no description'}`
    );
  }
  return plainResp;
}

interface ApplicationAlertPayload {
  jobTitle: string;
  companyName: string;
  fullName: string;
  applicantLocation: string;
  phone: string;
  whatsapp: string;
  email: string;
  coverNote: string;
  isTest?: boolean;
}

async function sendApplicationAlertToTelegram(
  env: ReturnType<typeof getTelegramEnv>,
  payload: ApplicationAlertPayload
): Promise<TelegramApiResponse> {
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

  // Note: Telegram inline buttons only support https:// URLs (never tel:)
  const buttons: { text: string; url: string }[] = [];
  const waUrl = buildSafeWhatsAppUrl(payload.whatsapp || payload.phone);
  if (waUrl) {
    buttons.push({ text: '💬 Fur WhatsApp', url: waUrl });
  }
  const safeAppUrl = getSafePublicHttpsUrl(env.appUrl);
  if (safeAppUrl) {
    buttons.push({ text: '📋 Fur Maamulka', url: safeAppUrl });
  }

  const targetChat = resolveApplicationChatId(env);
  if (!targetChat.chatId) {
    return {
      ok: false,
      error_code: 400,
      description: 'chat_id_missing',
    };
  }

  return sendTelegramMessageWithFallback(
    env.token,
    targetChat.chatId,
    lines.join('\n'),
    buttons.length > 0 ? { inline_keyboard: [buttons] } : undefined
  );
}

function translateTelegramError(code?: number, description?: string): string {
  const desc = (description || '').toLowerCase();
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

function timingSafeMatch(expected: string, provided: string): boolean {
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(provided, 'utf8');
  if (a.length === 0 || a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Bounded in-memory rate limit for public application alert forwarding
const notifyRateMap = new Map<string, { count: number; resetAt: number }>();

function checkNotifyRateLimit(ip: string): boolean {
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

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // 1) Admin-only: Check Telegram configuration status & bot identity
  app.get('/api/telegram/status', async (req: Request, res: Response) => {
    const admin = await verifyAdminBearerToken(req);
    if (!admin) {
      res.status(401).json({ ok: false, error: 'Ogolaansho maamul ayaa loo baahan yahay.' });
      return;
    }

    const env = getTelegramEnv();
    const tokenConfigured = env.token.length > 10;
    const adminChatConfigured = env.adminChatId.length > 0;
    const channelConfigured = env.channelId.length > 0;
    const appTarget = resolveApplicationChatId(env);
    const applicationAlertsReady = tokenConfigured && appTarget.source !== 'none';
    const webhookSecretConfigured = env.webhookSecret.length >= 16;

    let botUsername: string | null = null;
    let botError: string | null = null;

    if (tokenConfigured) {
      try {
        const me = await callTelegramApi<{ username?: string; first_name?: string }>(
          env.token,
          'getMe'
        );
        if (me.ok && me.result) {
          botUsername = me.result.username || me.result.first_name || null;
        } else {
          botError = translateTelegramError(me.error_code, me.description);
        }
      } catch {
        botError = 'Lama xiriiri karin server-ka Telegram hadda.';
      }
    }

    res.json({
      ok: true,
      configured: tokenConfigured && (adminChatConfigured || channelConfigured),
      tokenConfigured,
      adminChatConfigured,
      channelConfigured,
      applicationAlertsReady,
      applicationTargetSource: appTarget.source,
      webhookSecretConfigured,
      botUsername,
      botError,
      lastNotifyAttempt,
    });
  });

  // 2) Admin-only: Send a test message to verify zero-error connection
  app.post('/api/telegram/test', async (req: Request, res: Response) => {
    const admin = await verifyAdminBearerToken(req);
    if (!admin) {
      res.status(401).json({ ok: false, error: 'Ogolaansho maamul ayaa loo baahan yahay.' });
      return;
    }

    const env = getTelegramEnv();
    if (!env.token) {
      res.status(400).json({
        ok: false,
        error: 'TELEGRAM_BOT_TOKEN lama gelin Settings -> Secrets.',
      });
      return;
    }

    const targetChat = env.adminChatId || env.channelId;
    if (!targetChat) {
      res.status(400).json({
        ok: false,
        error: 'Fadlan geli TELEGRAM_ADMIN_CHAT_ID ama TELEGRAM_CHANNEL_ID.',
      });
      return;
    }

    try {
      const me = await callTelegramApi<{ username?: string }>(env.token, 'getMe');
      if (!me.ok) {
        res.status(400).json({
          ok: false,
          error: translateTelegramError(me.error_code, me.description),
        });
        return;
      }

      const text = [
        '✅ <b>Tijaabada Xiriirka Shaqadoon</b>',
        '',
        'Telegram Bot-kaagu si guul leh ayuu ugu xiran yahay website-ka <b>Shaqadoon</b> iyadoo aan lahayn wax iska hor imaad ama qalad ah.',
      ].join('\n');

      const sent = await callTelegramApi(env.token, 'sendMessage', {
        chat_id: targetChat,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      });

      if (!sent.ok) {
        res.status(400).json({
          ok: false,
          error: translateTelegramError(sent.error_code, sent.description),
        });
        return;
      }

      res.json({
        ok: true,
        botUsername: me.result?.username || null,
        usedTarget: env.adminChatId ? 'admin' : 'channel',
        message: env.adminChatId
          ? 'Farriinta tijaabada si guul leh ayaa loogu diray Telegram!'
          : 'Farriinta tijaabada waxaa loo diray Channel-ka, laakiin TELEGRAM_ADMIN_CHAT_ID lama gelin (ogeysiisyada codsiyadu waxay u baahan yihiin TELEGRAM_ADMIN_CHAT_ID).',
      });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'Qalad shabakadeed ayaa dhacay intii Telegram lala xiriirayay.',
      });
    }
  });

  // 2b) Admin-only: Send a sample application alert through the exact same code path as real submissions
  app.post('/api/telegram/test-application', async (req: Request, res: Response) => {
    const admin = await verifyAdminBearerToken(req);
    if (!admin) {
      res.status(401).json({ ok: false, error: 'Ogolaansho maamul ayaa loo baahan yahay.' });
      return;
    }

    const env = getTelegramEnv();
    if (!env.token) {
      res.status(400).json({
        ok: false,
        error: 'TELEGRAM_BOT_TOKEN lama gelin Settings -> Secrets.',
      });
      return;
    }
    const appTarget = resolveApplicationChatId(env);
    if (!appTarget.chatId) {
      recordNotifyAttempt(false, 'TELEGRAM_ADMIN_CHAT_ID lama gelin.', 'test');
      res.status(400).json({
        ok: false,
        error:
          'TELEGRAM_ADMIN_CHAT_ID lama gelin Settings -> Secrets. Ogeysiisyada codsiyada shaqada (Diwaanka) waxay u baahan yihiin Chat ID-gaaga gaarka ah.',
      });
      return;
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
        res.status(400).json({
          ok: false,
          error: msg,
        });
        return;
      }

      recordNotifyAttempt(true, 'Tijaabada codsiga si guul leh ayaa loo diray.', 'test');
      res.json({
        ok: true,
        message: 'Tijaabada ogeysiiska codsiga shaqada si guul leh ayaa loogu diray Telegram!',
      });
    } catch {
      recordNotifyAttempt(false, 'Qalad shabakadeed intii Telegram lala xiriirayay.', 'test');
      res.status(502).json({
        ok: false,
        error: 'Qalad shabakadeed ayaa dhacay intii tijaabada codsiga la dirayay.',
      });
    }
  });

  // 3) Admin-only: Publish a job listing card to Telegram Channel (or Admin Chat)
  app.post('/api/telegram/publish-job', async (req: Request, res: Response) => {
    const admin = await verifyAdminBearerToken(req);
    if (!admin) {
      res.status(401).json({ ok: false, error: 'Ogolaansho maamul ayaa loo baahan yahay.' });
      return;
    }

    const env = getTelegramEnv();
    const targetChat = env.channelId || env.adminChatId;
    if (!env.token || !targetChat) {
      res.status(400).json({
        ok: false,
        error: 'Marka hore ku dar TELEGRAM_BOT_TOKEN iyo TELEGRAM_CHANNEL_ID (ama TELEGRAM_ADMIN_CHAT_ID) gudaha Secrets.',
      });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
    const title = clampText(body.title, 140);
    const companyName = clampText(body.companyName, 140);
    const category = clampText(body.category, 80);
    const city = clampText(body.city, 80);
    const employmentType = clampText(body.employmentType, 40);
    const summary = clampText(body.summary, 600);
    const rawImageUrl = clampText(body.imageUrl, 500);

    if (title.length < 2 || companyName.length < 2) {
      res.status(400).json({
        ok: false,
        error: 'Xogta shaqadu ma dhameystirna.',
      });
      return;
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
      ? {
          inline_keyboard: [[{ text: '📝 Ka Codso Shaqadoon', url: safeAppUrl }]],
        }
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
          res.json({ ok: true, message: 'Shaqada sawirkeeda si guul leh ayaa loogu diray Telegram.' });
          return;
        }
      }

      // Clean automatic fallback to sendMessage (with button, no button, or plain text fallback)
      const msgRes = await sendTelegramMessageWithFallback(
        env.token,
        targetChat,
        text,
        replyMarkup
      );

      if (!msgRes.ok) {
        res.status(400).json({
          ok: false,
          error: translateTelegramError(msgRes.error_code, msgRes.description),
        });
        return;
      }

      res.json({ ok: true, message: 'Shaqada si guul leh ayaa loogu diray Telegram.' });
    } catch {
      res.status(502).json({
        ok: false,
        error: 'Lama diri karin farriinta Telegram hadda.',
      });
    }
  });

  // 4) Non-blocking notification when a candidate submits an application (Diwaanka alert)
  app.post('/api/telegram/notify-application', async (req: Request, res: Response) => {
    const clientIp = req.ip || 'unknown';
    if (!checkNotifyRateLimit(clientIp)) {
      res.status(429).json({ ok: false, error: 'Codsiyo badan oo isku xiga. Fadlan sug wax yar.' });
      return;
    }

    const env = getTelegramEnv();
    const appTarget = resolveApplicationChatId(env);
    if (!env.token || !appTarget.chatId) {
      recordNotifyAttempt(
        false,
        !env.token
          ? 'TELEGRAM_BOT_TOKEN lama gelin.'
          : 'TELEGRAM_ADMIN_CHAT_ID lama gelin.',
        'application'
      );
      // Return 200 configured:false so applications work cleanly with zero console errors before bot setup
      res.json({ ok: false, configured: false });
      return;
    }

    const body = (req.body || {}) as Record<string, unknown>;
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
      res.status(400).json({ ok: false, error: 'Xogta codsiga ma saxna.' });
      return;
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
        res.json({ ok: true, configured: true });
      } else {
        const msg = translateTelegramError(sent.error_code, sent.description);
        recordNotifyAttempt(false, msg, 'application');
        res.json({ ok: false, configured: true, error: msg });
      }
    } catch (err) {
      console.warn(
        'Telegram notify-application exception:',
        err instanceof Error ? err.message : String(err)
      );
      recordNotifyAttempt(false, 'Qalad shabakadeed intii dalabka la dirayay.', 'application');
      res.json({ ok: false, configured: true });
    }
  });

  // 5) Optional Webhook endpoint (eliminates getUpdates 409 Conflict completely)
  app.post('/api/telegram/webhook', async (req: Request, res: Response) => {
    const env = getTelegramEnv();
    const providedSecret = String(req.headers['x-telegram-bot-api-secret-token'] || '');
    if (
      !env.token ||
      env.webhookSecret.length < 16 ||
      !timingSafeMatch(env.webhookSecret, providedSecret)
    ) {
      res.status(401).json({ ok: false });
      return;
    }

    const update = (req.body || {}) as {
      message?: { chat?: { id?: number | string }; text?: string };
    };
    const chatId = update.message?.chat?.id;
    const rawText = clampText(update.message?.text, 200);

    // Acknowledge immediately to prevent Telegram retry loops
    res.json({ ok: true });

    if (!chatId || !rawText.startsWith('/')) return;

    const command = rawText.split(/\s+/)[0].toLowerCase().split('@')[0];
    if (command === '/start' || command === '/help') {
      const safeAppUrl = getSafePublicHttpsUrl(env.appUrl);
      const replyLines = [
        'Ku soo dhowow <b>Shaqadoon Bot</b>! 👋',
        '',
        'Bot-kan wuxuu ku xiran yahay website-ka <b>Shaqadoon</b>:',
        '• Waxaad ku helaysaa ogeysiis marka codsi cusub soo dhaco (Diwaanka).',
        '• Maamulku wuxuu toos uga daabici karaa shaqooyin cusub.',
        '',
        `Chat ID-gaaga (haddii aad u baahan tahay): <code>${escapeHtml(String(chatId))}</code>`,
      ];
      try {
        await callTelegramApi(env.token, 'sendMessage', {
          chat_id: chatId,
          text: replyLines.join('\n'),
          parse_mode: 'HTML',
          disable_web_page_preview: true,
          ...(safeAppUrl
            ? {
                reply_markup: {
                  inline_keyboard: [[{ text: '🌐 Fur Shaqadoon', url: safeAppUrl }]],
                },
              }
            : {}),
        });
      } catch {
        // Ignore outbound reply failure after webhook ack
      }
    }
  });

  if (NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Shaqadoon server running on http://localhost:${PORT}`);
  });
}

void startServer();

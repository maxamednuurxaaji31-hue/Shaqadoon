import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { auth } from '../firebase';

interface LastNotifyAttempt {
  at: string;
  ok: boolean;
  reason: string;
  source: 'application' | 'test';
}

interface TelegramStatusResponse {
  ok: boolean;
  configured?: boolean;
  tokenConfigured?: boolean;
  adminChatConfigured?: boolean;
  channelConfigured?: boolean;
  applicationAlertsReady?: boolean;
  applicationTargetSource?: 'admin' | 'private_channel_fallback' | 'none';
  webhookSecretConfigured?: boolean;
  botUsername?: string | null;
  botError?: string | null;
  lastNotifyAttempt?: LastNotifyAttempt | null;
  error?: string;
}

export async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error('Fadlan ku soo gal Gmail-ka maamulka.');
  }
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };
}

export function TelegramSettingsPanel() {
  const [status, setStatus] = useState<TelegramStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [testingApp, setTestingApp] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const loadStatus = useCallback(async () => {
    setLoading(true);
    try {
      const headers = await getAdminAuthHeaders();
      const resp = await fetch('/api/telegram/status', { headers });
      const data = (await resp.json()) as TelegramStatusResponse;
      if (!resp.ok) {
        setStatus({ ok: false, error: data.error || 'Lama hubin karin xiriirka Telegram.' });
      } else {
        setStatus(data);
      }
    } catch {
      setStatus({ ok: false, error: 'Server-ka Telegram lagama helin jawaab hadda.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStatus();
  }, [loadStatus]);

  const handleTestConnection = async () => {
    setTesting(true);
    setFeedback(null);
    try {
      const headers = await getAdminAuthHeaders();
      const resp = await fetch('/api/telegram/test', {
        method: 'POST',
        headers,
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (resp.ok && data.ok) {
        setFeedback({
          type: 'success',
          text: data.message || 'Farriinta tijaabada si guul leh ayaa loo diray!',
        });
        void loadStatus();
      } else {
        setFeedback({
          type: 'error',
          text: data.error || 'Tijaabadu ma guuleysan. Hubi xogta Secrets.',
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Qalad shabakadeed ayaa dhacay intii tijaabada lagu jiray.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleTestApplicationAlert = async () => {
    setTestingApp(true);
    setFeedback(null);
    try {
      const headers = await getAdminAuthHeaders();
      const resp = await fetch('/api/telegram/test-application', {
        method: 'POST',
        headers,
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (resp.ok && data.ok) {
        setFeedback({
          type: 'success',
          text:
            data.message ||
            'Tijaabada ogeysiiska codsiga si guul leh ayaa loo diray!',
        });
      } else {
        setFeedback({
          type: 'error',
          text:
            data.error ||
            'Tijaabada ogeysiiska codsiga ma guuleysan. Hubi TELEGRAM_ADMIN_CHAT_ID.',
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        text: 'Qalad shabakadeed ayaa dhacay intii tijaabada codsiga lagu jiray.',
      });
    } finally {
      setTestingApp(false);
    }
  };

  const rows = [
    {
      name: 'TELEGRAM_BOT_TOKEN',
      done: Boolean(status?.tokenConfigured),
      note: 'Token-ka aad ka qaadatay @BotFather.',
    },
    {
      name: 'TELEGRAM_ADMIN_CHAT_ID',
      done: Boolean(status?.adminChatConfigured),
      note: 'Chat ID-ga maamulka ee helaya ogeysiisyada Diwaanka.',
    },
    {
      name: 'TELEGRAM_CHANNEL_ID',
      done: Boolean(status?.channelConfigured),
      note: 'Channel-ka shaqooyinka lagu daabacayo (@username ama -100...).',
    },
    {
      name: 'TELEGRAM_WEBHOOK_SECRET',
      done: Boolean(status?.webhookSecretConfigured),
      note: 'Ikhtiyaari: eray sir ah (16+ xaraf) haddii aad webhook shiddo.',
    },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Status Summary Card */}
      <div className="p-5 sm:p-6 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E6E8EF] pb-4">
          <div className="flex flex-col gap-1">
            <h2 className="font-headline text-lg font-bold text-[#0B1C30]">
              Xiriirka Telegram Bot
            </h2>
            <p className="text-sm text-[#44474E]">
              Si toos ah uga hel ogeysiis marka qof shaqo dalbado, shaqooyinkana hal gujin ugu dir channel-kaaga Telegram.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => {
                setFeedback(null);
                void loadStatus();
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-white text-[#0F2547] text-sm font-semibold hover:bg-[#ECF0FF] disabled:opacity-60"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Hubi Xaaladda</span>
            </button>

            <button
              type="button"
              disabled={testing || testingApp || loading || !status?.configured}
              onClick={() => void handleTestConnection()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg bg-[#0F2547] text-white text-sm font-semibold hover:opacity-90 disabled:opacity-50"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>{testing ? 'Waa la dirayaa...' : 'Tijaabi Xiriirka'}</span>
            </button>

            <button
              type="button"
              disabled={
                testing ||
                testingApp ||
                loading ||
                !(status?.applicationAlertsReady || status?.adminChatConfigured)
              }
              onClick={() => void handleTestApplicationAlert()}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg bg-[#F59E0B] text-[#2A1700] text-sm font-semibold hover:opacity-95 disabled:opacity-50"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span>
                {testingApp ? 'Waa la dirayaa...' : 'Tijaabi Codsiga'}
              </span>
            </button>
          </div>
        </div>

        {feedback && (
          <div
            className={`flex items-start gap-2.5 px-4 py-3 rounded-lg text-sm font-semibold ${
              feedback.type === 'success'
                ? 'bg-[#DCFCE7] text-[#14532D]'
                : 'bg-[#FFEEDE] text-[#BA1A1A]'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {loading ? (
          <div className="h-24 rounded-lg bg-[#E9EEF7] animate-pulse" />
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-lg bg-[#F4F7FC] text-sm">
              <span className="font-semibold text-[#0B1C30]">
                {status?.configured
                  ? status.botUsername
                    ? `Diyaar: @${status.botUsername} wuu ku xiran yahay`
                    : 'Xogta aasaasiga ah waa la geliyay'
                  : 'Weli lama xirin — ku dar furayaasha hoose gudaha Secrets'}
              </span>
              {status?.botError && (
                <span className="text-xs font-semibold text-[#BA1A1A]">
                  {status.botError}
                </span>
              )}
              {!status?.ok && status?.error && (
                <span className="text-xs font-semibold text-[#BA1A1A]">
                  {status.error}
                </span>
              )}
            </div>

            {status?.configured && !status?.adminChatConfigured && status?.applicationTargetSource !== 'private_channel_fallback' && (
              <div className="px-4 py-3 rounded-lg bg-[#FFEEDE] text-xs font-semibold text-[#472A00] leading-relaxed">
                Digniin: <code className="font-mono">TELEGRAM_ADMIN_CHAT_ID</code> lama gelin. Si dalabaadka shaqada (Diwaanka) ugu soo dhacaan Telegram-kaaga gaarka ah, ku dar <code className="font-mono">TELEGRAM_ADMIN_CHAT_ID</code> gudaha Settings → Secrets.
              </div>
            )}

            {status?.applicationTargetSource === 'private_channel_fallback' && (
              <div className="px-4 py-3 rounded-lg bg-[#ECF0FF] text-xs font-semibold text-[#031B3D] leading-relaxed">
                Dalabaadka shaqada waxay hadda toos ugu socdaan Chat ID-ga gaarka ah ee ku jira <code className="font-mono">TELEGRAM_CHANNEL_ID</code>. Waxaa ku habboon inaad sidoo kale ku darto <code className="font-mono">TELEGRAM_ADMIN_CHAT_ID</code>.
              </div>
            )}

            {status?.lastNotifyAttempt && (
              <div
                className={`px-4 py-3 rounded-lg text-xs font-semibold leading-relaxed ${
                  status.lastNotifyAttempt.ok
                    ? 'bg-[#DCFCE7] text-[#14532D]'
                    : 'bg-[#FFEEDE] text-[#BA1A1A]'
                }`}
              >
                {status.lastNotifyAttempt.source === 'test'
                  ? 'Tijaabadii codsiga u dambeysay: '
                  : 'Dalabkii shaqo ee u dambeeyay: '}
                {status.lastNotifyAttempt.reason}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {rows.map((row) => (
                <div
                  key={row.name}
                  className="p-3.5 rounded-lg border border-[#D9DDE7] bg-white flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <code className="font-mono text-xs font-semibold text-[#0F2547] break-all">
                      {row.name}
                    </code>
                    <p className="text-xs text-[#44474E] mt-1">{row.note}</p>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-semibold ${
                      row.done ? 'text-[#15803D]' : 'text-[#44474E]'
                    }`}
                  >
                    {row.done ? 'La geliyay' : 'Maqan'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Conflict-Free Setup Guide */}
      <div className="p-5 sm:p-6 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] flex flex-col gap-4">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-[#0F2547]" aria-hidden="true" />
          <h3 className="font-headline text-base font-bold text-[#0B1C30]">
            Tallaabooyinka Xiridda (Iska hor imaad &amp; Qalad La&apos;aan)
          </h3>
        </div>

        <ol className="flex flex-col gap-3 text-sm text-[#44474E] leading-relaxed list-decimal list-inside">
          <li>
            Telegram ka fur <strong className="text-[#0B1C30]">@BotFather</strong>, dir{' '}
            <code className="font-mono text-xs bg-[#F4F7FC] px-1.5 py-0.5 rounded">/newbot</code>,
            kuna qaado <code className="font-mono text-xs bg-[#F4F7FC] px-1.5 py-0.5 rounded">TELEGRAM_BOT_TOKEN</code>.
          </li>
          <li>
            Fur bot-kaaga cusub oo riix <strong className="text-[#0B1C30]">Start</strong> (si Telegram uu kuugu oggolaado farriin).
            Kadib hel <strong className="text-[#0B1C30]">Chat ID</strong>-gaaga adigoo isticmaalaya <strong className="text-[#0B1C30]">@userinfobot</strong>.
          </li>
          <li>
            Haddii aad rabto in shaqooyinka cusub lagu daabaco <strong className="text-[#0B1C30]">Channel</strong>,
            ku dar bot-ka channel-ka kana dhig <strong className="text-[#0B1C30]">Administrator (Post Messages)</strong>,
            kadib qor magaca channel-ka (tusaale: <code className="font-mono text-xs bg-[#F4F7FC] px-1.5 py-0.5 rounded">@shaqadoonjobs</code>) ama ID-ga <code className="font-mono text-xs bg-[#F4F7FC] px-1.5 py-0.5 rounded">-100...</code>.
          </li>
          <li>
            Fur <strong className="text-[#0B1C30]">Settings → Secrets</strong> oo ku dar magacyada sare (waligaa token-ka ha gelin koodhka ama foomamka bogga).
          </li>
          <li>
            Ku soo noqo boggan oo riix <strong className="text-[#0B1C30]">Tijaabi Xiriirka</strong>. Intaa ka dib, codsi kasta oo cusub toos buu kuugu soo dhacayaa, shaqo kastana hal gujin ayaad ugu diri kartaa channel-ka.
          </li>
        </ol>

        <div className="p-3.5 rounded-lg bg-[#ECF0FF] text-xs text-[#031B3D] leading-relaxed">
          <strong>Maxaa looga hortagay iska hor imaadka (409 Conflict)?</strong> Nidaamkani ma isticmaalo{' '}
          <code className="font-mono">getUpdates</code> polling — wuxuu kaliya adeegsadaa diritaan server-side ah oo ammaan ah iyo webhook sir leh (<code className="font-mono">/api/telegram/webhook</code>). Haddii sawir shaqo uusan Telegram ka furmi karin, wuxuu si toos ah ugu beddelayaa qoraal nadiif ah si aanay farriintu u baaqan.
        </div>
      </div>
    </div>
  );
}

import { User } from 'firebase/auth';
import { JobApplication } from '../types';

export const ADMIN_EMAIL = 'maxamednuurxaaji31@gmail.com';

export function isVerifiedAdmin(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === ADMIN_EMAIL.toLowerCase()
  );
}

export const BUILT_IN_JOB_PHOTOS: {
  label: string;
  url: string;
  alt: string;
}[] = [
  {
    label: 'Software & IT (Hargeysa)',
    url: '/src/assets/images/job_software_hargeisa_1797574614315.jpg',
    alt: 'Injineer software Soomaaliyeed oo ku shaqaynaysa kombiyuutar xafiis casri ah',
  },
  {
    label: 'Maaliyadda & Bangiga',
    url: '/src/assets/images/job_finance_mogadishu_1797574614904.jpg',
    alt: 'Madax xisaabaad Soomaaliyeed oo eegaya warbixinaha maaliyadda xafiis bangi',
  },
  {
    label: 'Isgaarsiinta & Amniga',
    url: '/src/assets/images/job_network_telecom_1797574617090.jpg',
    alt: 'Khabiir amniga shabakadda oo baaraysa qalabka fiber optic-ga iyo shaashadaha kormeerka',
  },
  {
    label: "Hay'adaha (NGO)",
    url: '/src/assets/images/job_ngo_garowe_1797574616379.jpg',
    alt: 'Koox iskuduwaha mashaariicda oo ka wada tashanaya qorshayaasha horumarinta bulshada',
  },
  {
    label: 'Shaqo Fog & UI/UX',
    url: '/src/assets/images/job_uiux_remote_1797574617516.jpg',
    alt: 'Naqshadeeye UI/UX oo ka shaqaynaysa meel fog iyadoo diyaarinaysa naqshadda app-ka mobaylka',
  },
  {
    label: 'Saadka & Dekedda',
    url: '/src/assets/images/job_logistics_kismaayo_1797574617942.jpg',
    alt: 'Maamulaha saadka iyo dekedda oo kormeeraya rarka iyo kontaynarada dekedda',
  },
];

export function isSafeJobImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/images/')) return true;
  if (/^media:[a-zA-Z0-9_-]{1,64}$/.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export interface CompressedJobImage {
  mimeType: 'image/jpeg';
  base64Data: string;
  previewUrl: string;
}

export async function compressImageToRasterPayload(
  file: File
): Promise<CompressedJobImage> {
  const allowedTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);
  if (!allowedTypes.has(file.type)) {
    throw new Error('Fadlan dooro sawir ah JPG, PNG, ama WebP.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Sawirku aad buu u weyn yahay (ugu badnaan 10MB).');
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Sawirka lama furi karin.'));
      el.src = bitmapUrl;
    });

    const maxWidth = 720;
    const scale = img.width > maxWidth ? maxWidth / img.width : 1;
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Nidaamka sawir-yaraynta ma shaqaynayo.');
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    let quality = 0.74;
    let blob: Blob | null = null;
    let base64Data = '';

    for (let attempt = 0; attempt < 4; attempt += 1) {
      blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, 'image/jpeg', quality)
      );
      if (!blob) break;

      const buffer = await blob.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      let binary = '';
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
      }
      base64Data = btoa(binary);
      if (base64Data.length <= 210000) {
        break;
      }
      quality -= 0.14;
    }

    if (!blob || !base64Data || base64Data.length > 210000) {
      throw new Error('Sawirka lama yarayn karin heerka la oggol yahay.');
    }

    const previewUrl = URL.createObjectURL(blob);
    return {
      mimeType: 'image/jpeg',
      base64Data,
      previewUrl,
    };
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}

export function buildWhatsAppHref(rawPhone: string): string | null {
  const digits = rawPhone.replace(/\D/g, '');
  if (digits.length < 6) return null;
  const normalized = digits.startsWith('0') ? `252${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}`;
}

export function buildTelHref(rawPhone: string): string | null {
  const trimmed = rawPhone.trim();
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < 5) return null;
  return `tel:${hasPlus ? '+' : ''}${digits}`;
}

function escapeCsvCell(value: string): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportApplicationsCsv(
  applications: JobApplication[],
  filename = 'shaqadoon_diwaanka_codsiyada.csv'
): void {
  const hasLegacyEmail = applications.some((app) => Boolean(app.email?.trim()));

  const headers = [
    'Tirada',
    'Magaca Buuxa',
    'Shaqada',
    'Shirkadda',
    'Goobta Codsadaha',
    'Taleefanka',
    'WhatsApp',
    ...(hasLegacyEmail ? ['Iimaylka'] : []),
    'Faahfaahin Kooban',
    'Xaaladda',
    'Taariikhda La Diray',
  ];

  const rows = applications.map((app, index) =>
    [
      String(index + 1),
      app.fullName,
      app.jobTitle,
      app.companyName,
      app.applicantLocation || app.city,
      app.phone,
      app.whatsapp || app.phone,
      ...(hasLegacyEmail ? [app.email || ''] : []),
      app.coverNote || '',
      app.status,
      app.submittedLabel,
    ]
      .map(escapeCsvCell)
      .join(',')
  );

  const csvContent = `\uFEFF${[headers.map(escapeCsvCell).join(','), ...rows].join('\r\n')}`;
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

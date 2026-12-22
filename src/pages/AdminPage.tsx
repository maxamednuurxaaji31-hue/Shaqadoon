import { ChangeEvent, FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  CalendarCheck,
  CheckCircle2,
  Download,
  FileText,
  ImagePlus,
  LogIn,
  LogOut,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  getAdminAuthHeaders,
  TelegramSettingsPanel,
} from '../components/TelegramSettingsPanel';
import { useJobImageSrc } from '../hooks/useJobImageSrc';
import {
  ApplicationStatus,
  EmploymentType,
  JobApplication,
  JobFormInput,
  JobListing,
} from '../types';
import {
  buildTelHref,
  buildWhatsAppHref,
  BUILT_IN_JOB_PHOTOS,
  CompressedJobImage,
  compressImageToRasterPayload,
  exportApplicationsCsv,
  isSafeJobImageUrl,
} from '../utils/adminAndMedia';

interface AdminPageProps {
  isSignedIn: boolean;
  isAdmin: boolean;
  userEmail: string;
  signingIn: boolean;
  authError: string | null;
  jobs: JobListing[];
  loadingJobs: boolean;
  applications: JobApplication[];
  loadingApplications: boolean;
  applicationsError?: string | null;
  onSignIn: () => void;
  onSignOut: () => void;
  onExploreJobs: () => void;
  onRefreshDiwaanka: () => void;
  onSaveJob: (
    input: JobFormInput,
    editingJobId?: string,
    uploadedMedia?: CompressedJobImage | null
  ) => Promise<JobListing>;
  onDeleteJob: (job: JobListing) => Promise<void>;
  onUpdateApplicationStatus: (
    applicationId: string,
    status: ApplicationStatus
  ) => Promise<void>;
  onDeleteApplication: (applicationId: string) => Promise<void>;
}

const DEFAULT_JOB_CATEGORIES: string[] = [
  'IT',
  'Maaliyadda',
  "Hay'adaha",
  'Saadka',
  'Remote',
  'Caafimaadka',
  'Waxbarashada',
  'Suuqgeynta',
];

const EMPLOYMENT_TYPES: EmploymentType[] = [
  'Waqti Buuxa',
  'Qandaraas',
  'Remote',
];

const STATUS_OPTIONS: ApplicationStatus[] = [
  'La helay',
  'La eegayaa',
  'Wareysi',
  'La noqday',
];

function AdminJobThumb({
  imageUrl,
  alt,
  companyName,
}: {
  imageUrl: string;
  alt: string;
  companyName: string;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = useJobImageSrc(imageUrl);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  if (failed || !resolved) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-1 p-3 bg-gradient-to-br from-[#1C3053] to-[#0F2547] text-white text-center">
        <Briefcase className="w-6 h-6 text-[#F59E0B]" aria-hidden="true" />
        <span className="text-xs font-semibold line-clamp-1">{companyName}</span>
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="w-full h-full object-cover"
    />
  );
}

interface JobEditorModalProps {
  isOpen: boolean;
  editingJob: JobListing | null;
  categorySuggestions: string[];
  onClose: () => void;
  onSave: (
    input: JobFormInput,
    editingJobId?: string,
    uploadedMedia?: CompressedJobImage | null
  ) => Promise<JobListing>;
}

function JobEditorModal({
  isOpen,
  editingJob,
  categorySuggestions,
  onClose,
  onSave,
}: JobEditorModalProps) {
  const [title, setTitle] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [category, setCategory] = useState('');
  const [employmentType, setEmploymentType] = useState<EmploymentType>('Waqti Buuxa');
  const [city, setCity] = useState('Muqdisho');
  const [summary, setSummary] = useState('');
  const [responsibilitiesText, setResponsibilitiesText] = useState('');
  const [requirementsText, setRequirementsText] = useState('');
  const [imageUrl, setImageUrl] = useState(BUILT_IN_JOB_PHOTOS[0].url);
  const [imageAlt, setImageAlt] = useState('');
  const [uploadedMedia, setUploadedMedia] = useState<CompressedJobImage | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resolvedPreviewSrc = useJobImageSrc(
    uploadedMedia ? '' : imageUrl
  );

  useEffect(() => {
    if (!isOpen) return;
    setErrorMsg(null);
    setUploadedMedia(null);
    if (editingJob) {
      setTitle(editingJob.title);
      setCompanyName(editingJob.companyName);
      setCategory(editingJob.category);
      setEmploymentType(editingJob.employmentType);
      setCity(editingJob.city);
      setSummary(editingJob.summary);
      setResponsibilitiesText(editingJob.responsibilities.join('\n'));
      setRequirementsText(editingJob.requirements.join('\n'));
      setImageUrl(editingJob.imageUrl);
      setImageAlt(editingJob.imageAlt);
    } else {
      setTitle('');
      setCompanyName('');
      setCategory('');
      setEmploymentType('Waqti Buuxa');
      setCity('Muqdisho');
      setSummary('');
      setResponsibilitiesText('');
      setRequirementsText('');
      setImageUrl(BUILT_IN_JOB_PHOTOS[0].url);
      setImageAlt('');
    }
  }, [isOpen, editingJob]);

  if (!isOpen) return null;

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setCompressing(true);
    try {
      const compressed = await compressImageToRasterPayload(file);
      setUploadedMedia(compressed);
      if (!imageAlt.trim()) {
        setImageAlt(
          title.trim()
            ? `${title.trim()} — ${companyName.trim() || 'Shaqadoon'}`
            : 'Sawirka goobta shaqada'
        );
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Sawirka lama soo gelin karin.'
      );
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (title.trim().length < 2) {
      setErrorMsg('Fadlan geli cinwaanka shaqada.');
      return;
    }
    if (companyName.trim().length < 2) {
      setErrorMsg('Fadlan geli magaca shirkadda.');
      return;
    }
    if (category.trim().length < 2) {
      setErrorMsg('Fadlan qor ama dooro qaybta shaqada (ugu yaraan 2 xaraf).');
      return;
    }
    if (city.trim().length < 2) {
      setErrorMsg('Fadlan geli magaalada ama goobta shaqada.');
      return;
    }
    if (summary.trim().length < 10) {
      setErrorMsg('Fadlan qor sharaxaad kooban (ugu yaraan 10 xaraf).');
      return;
    }
    if (!uploadedMedia && !isSafeJobImageUrl(imageUrl)) {
      setErrorMsg(
        'Fadlan soo geli sawir, ka dooro kuwa diyaarsan, ama geli xiriir HTTPS sax ah.'
      );
      return;
    }

    const responsibilities = responsibilitiesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const requirements = requirementsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    setSaving(true);
    try {
      await onSave(
        {
          title: title.trim(),
          companyName: companyName.trim(),
          category: category.trim(),
          city: city.trim(),
          employmentType,
          summary: summary.trim(),
          responsibilities,
          requirements,
          imageUrl: imageUrl.trim(),
          imageAlt: imageAlt.trim() || `${title.trim()} — ${companyName.trim()}`,
        },
        editingJob?.id,
        uploadedMedia
      );
      onClose();
    } catch {
      setErrorMsg('Shaqada lama kaydin karin. Fadlan hubi gelitaankaaga maamul.');
    } finally {
      setSaving(false);
    }
  };

  const previewImageSrc = uploadedMedia
    ? uploadedMedia.previewUrl
    : resolvedPreviewSrc;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="job-editor-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B1C30]/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] p-5 sm:p-6 pb-safe flex flex-col gap-5 shadow-xl">
        <div className="sm:hidden w-10 h-1 rounded-full bg-[#C5C6CF] mx-auto -mb-2" />
        <div className="flex items-start justify-between gap-4 border-b border-[#D9DDE7] pb-4">
          <div>
            <span className="text-xs font-semibold text-[#0F2547]">
              Maamulka Shaqooyinka
            </span>
            <h3
              id="job-editor-title"
              className="font-headline text-xl font-bold text-[#0B1C30] mt-0.5"
            >
              {editingJob ? 'Wax ka Beddel Shaqada' : 'Ku Dar Shaqo Cusub'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Xir foomka shaqada"
            className="w-11 h-11 rounded-lg border border-[#C5C6CF] flex items-center justify-center text-[#44474E] hover:text-[#0F2547] hover:bg-[#F4F7FC] transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {errorMsg && (
            <p className="text-sm font-semibold text-[#BA1A1A] bg-[#FFEEDE] px-3 py-2 rounded-lg">
              {errorMsg}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="job-title-input"
                className="text-sm font-semibold text-[#0B1C30]"
              >
                Cinwaanka Shaqada
              </label>
              <input
                id="job-title-input"
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Tusaale: Software Engineer"
                className="w-full px-3 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-white text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="job-company-input"
                className="text-sm font-semibold text-[#0B1C30]"
              >
                Magaca Shirkadda / Hay&apos;adda
              </label>
              <input
                id="job-company-input"
                type="text"
                required
                maxLength={140}
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Tusaale: Dahabshiil Digital"
                className="w-full px-3 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-white text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="job-category-input"
                className="text-sm font-semibold text-[#0B1C30]"
              >
                Qaybta Shaqada
              </label>
              <input
                id="job-category-input"
                type="text"
                list="job-category-suggestions"
                required
                maxLength={80}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Qor qaybta (tusaale: Caafimaadka, IT...)"
                className="w-full px-3 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-white text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
              />
              <datalist id="job-category-suggestions">
                {categorySuggestions.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="job-type-select"
                className="text-sm font-semibold text-[#0B1C30]"
              >
                Nooca Shaqada
              </label>
              <select
                id="job-type-select"
                value={employmentType}
                onChange={(e) =>
                  setEmploymentType(e.target.value as EmploymentType)
                }
                className="w-full px-3 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-white text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
              >
                {EMPLOYMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="job-city-input"
                className="text-sm font-semibold text-[#0B1C30]"
              >
                Magaalada / Goobta
              </label>
              <input
                id="job-city-input"
                type="text"
                required
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Muqdisho, Hargeysa, Remote..."
                className="w-full px-3 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-white text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
              />
            </div>
          </div>

          {/* Job Image Section */}
          <div className="p-4 rounded-xl border border-[#C5C6CF] bg-[#F4F7FC] flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#0B1C30]">
                Sawirka Shaqada (16:9)
              </span>
              <label
                htmlFor="admin-job-image-upload"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-9 rounded-lg bg-[#0F2547] text-white text-xs font-semibold cursor-pointer hover:opacity-90"
              >
                <ImagePlus className="w-4 h-4" aria-hidden="true" />
                <span>
                  {compressing ? 'Waa la diyaarinayaa...' : 'Soo Geli Sawir (JPG/PNG)'}
                </span>
                <input
                  id="admin-job-image-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5 aspect-[16/9] rounded-lg overflow-hidden border border-[#C5C6CF] bg-[#E9EEF7]">
                {previewImageSrc ? (
                  <img
                    src={previewImageSrc}
                    alt={imageAlt || 'Horudhaca sawirka shaqada'}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-xs text-[#44474E] p-3 text-center">
                    Sawir lama dooran
                  </div>
                )}
              </div>

              <div className="sm:col-span-7 flex flex-col gap-2">
                <label
                  htmlFor="job-image-url-input"
                  className="text-xs font-semibold text-[#44474E]"
                >
                  Ama geli xiriirka sawirka (HTTPS URL)
                </label>
                <input
                  id="job-image-url-input"
                  type="text"
                  maxLength={500}
                  value={uploadedMedia ? 'Sawir cusub oo qalabka laga soo geliyay' : imageUrl}
                  disabled={Boolean(uploadedMedia)}
                  onChange={(e) => {
                    setUploadedMedia(null);
                    setImageUrl(e.target.value);
                  }}
                  placeholder="https://example.com/sawir.jpg"
                  className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-[#C5C6CF] bg-white text-[#0B1C30] text-base sm:text-xs focus:border-[#0F2547] focus:outline-none disabled:bg-[#E9EEF7]"
                />
                {uploadedMedia && (
                  <button
                    type="button"
                    onClick={() => setUploadedMedia(null)}
                    className="self-start text-xs font-semibold text-[#BA1A1A] hover:underline py-1"
                  >
                    Ka noqo sawirka la soo geliyay
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#44474E]">
                Ama si degdeg ah uga dooro sawirrada diyaarsan:
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {BUILT_IN_JOB_PHOTOS.map((preset) => {
                  const selected = !uploadedMedia && imageUrl === preset.url;
                  return (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setUploadedMedia(null);
                        setImageUrl(preset.url);
                        if (!imageAlt.trim()) setImageAlt(preset.alt);
                      }}
                      title={preset.label}
                      className={`rounded-lg overflow-hidden aspect-[16/9] border-2 transition-all ${
                        selected
                          ? 'border-[#F59E0B] ring-2 ring-[#F59E0B]/40'
                          : 'border-transparent hover:border-[#0F2547]'
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={preset.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="job-summary-input"
              className="text-sm font-semibold text-[#0B1C30]"
            >
              Sharaxaadda Shaqada
            </label>
            <textarea
              id="job-summary-input"
              required
              rows={3}
              maxLength={2000}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Qor faahfaahin guud oo ku saabsan booskan iyo deegaanka shaqada..."
              className="w-full px-3 py-2.5 rounded-lg border border-[#C5C6CF] bg-white text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="job-resp-input"
                className="text-sm font-semibold text-[#0B1C30]"
              >
                Waajibaadka (sadarkii hal qodob)
              </label>
              <textarea
                id="job-resp-input"
                rows={3}
                value={responsibilitiesText}
                onChange={(e) => setResponsibilitiesText(e.target.value)}
                placeholder={'Horumarinta barnaamijyada webka\nLa shaqaynta kooxda naqshadeynta'}
                className="w-full px-3 py-2.5 rounded-lg border border-[#C5C6CF] bg-white text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="job-req-input"
                className="text-sm font-semibold text-[#0B1C30]"
              >
                Shuruudaha (sadarkii hal qodob)
              </label>
              <textarea
                id="job-req-input"
                rows={3}
                value={requirementsText}
                onChange={(e) => setRequirementsText(e.target.value)}
                placeholder={'Ugu yaraan 2 sano oo khibrad ah\nAqoon wanaagsan oo Af-Soomaali ah'}
                className="w-full px-3 py-2.5 rounded-lg border border-[#C5C6CF] bg-white text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2 border-t border-[#D9DDE7]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-white text-[#0F2547] text-sm font-semibold hover:bg-[#F4F7FC]"
            >
              Ka Noqo
            </button>
            <button
              type="submit"
              disabled={saving || compressing}
              className="px-5 py-2.5 min-h-[44px] rounded-lg bg-[#F59E0B] text-[#2A1700] text-sm font-semibold hover:opacity-95 disabled:opacity-60"
            >
              {saving
                ? 'Waa la kaydinayaa...'
                : editingJob
                ? 'Kaydi Isbeddelka'
                : 'Daabac Shaqada'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function AdminPage({
  isSignedIn,
  isAdmin,
  userEmail,
  signingIn,
  authError,
  jobs,
  loadingJobs,
  applications,
  loadingApplications,
  applicationsError,
  onSignIn,
  onSignOut,
  onExploreJobs,
  onRefreshDiwaanka,
  onSaveJob,
  onDeleteJob,
  onUpdateApplicationStatus,
  onDeleteApplication,
}: AdminPageProps) {
  const [activeTab, setActiveTab] = useState<'diwaanka' | 'jobs' | 'telegram'>('diwaanka');

  // Diwaanka filters
  const [searchQuery, setSearchQuery] = useState('');
  const [jobFilter, setJobFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [selectedApplication, setSelectedApplication] =
    useState<JobApplication | null>(null);
  const [confirmDeleteAppId, setConfirmDeleteAppId] = useState<string | null>(null);

  // Job editor state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingJob, setEditingJob] = useState<JobListing | null>(null);
  const [confirmDeleteJobId, setConfirmDeleteJobId] = useState<string | null>(null);
  const [publishingTelegramJobId, setPublishingTelegramJobId] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handlePublishJobToTelegram = async (job: JobListing) => {
    setPublishingTelegramJobId(job.id);
    setActionNotice(null);
    try {
      const headers = await getAdminAuthHeaders();
      const resp = await fetch('/api/telegram/publish-job', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: job.title,
          companyName: job.companyName,
          category: job.category,
          city: job.city,
          employmentType: job.employmentType,
          summary: job.summary,
          imageUrl: job.imageUrl,
        }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (resp.ok && data.ok) {
        setActionNotice({
          type: 'success',
          text: data.message || `Shaqada "${job.title}" waxaa loo diray Telegram.`,
        });
      } else {
        setActionNotice({
          type: 'error',
          text: data.error || 'Shaqada lama diri karin Telegram hadda.',
        });
      }
    } catch {
      setActionNotice({
        type: 'error',
        text: 'Qalad ayaa dhacay intii shaqada Telegram loogu dirayay.',
      });
    } finally {
      setPublishingTelegramJobId(null);
    }
  };

  const filteredApplications = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      const matchJob = jobFilter === 'all' || app.jobId === jobFilter;
      const matchStatus = statusFilter === 'all' || app.status === statusFilter;
      const matchQuery =
        !q ||
        app.fullName.toLowerCase().includes(q) ||
        app.applicantLocation.toLowerCase().includes(q) ||
        app.phone.toLowerCase().includes(q) ||
        app.whatsapp.toLowerCase().includes(q) ||
        app.email.toLowerCase().includes(q) ||
        app.jobTitle.toLowerCase().includes(q) ||
        app.companyName.toLowerCase().includes(q);
      return matchJob && matchStatus && matchQuery;
    });
  }, [applications, searchQuery, jobFilter, statusFilter]);

  const interviewCount = useMemo(
    () => applications.filter((a) => a.status === 'Wareysi').length,
    [applications]
  );

  const categorySuggestions = useMemo(() => {
    const seen = new Set<string>(DEFAULT_JOB_CATEGORIES);
    jobs.forEach((job) => {
      const cat = job.category.trim();
      if (cat) seen.add(cat);
    });
    return Array.from(seen);
  }, [jobs]);

  // Single-Gmail Admin Gate
  if (!isSignedIn) {
    return (
      <section className="py-16 bg-[#F4F7FC] min-h-[70vh] flex items-center">
        <div className="max-w-lg mx-auto px-4 w-full">
          <div className="p-8 rounded-2xl bg-[#FDFCFF] border border-[#C5C6CF] flex flex-col items-center text-center gap-5">
            <div className="w-14 h-14 rounded-xl bg-[#0F2547] text-[#F59E0B] flex items-center justify-center">
              <ShieldCheck className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-2">
              <h1 className="font-headline text-2xl font-bold text-[#0B1C30]">
                Gelitaanka Maamulka
              </h1>
              <p className="text-sm text-[#44474E] leading-relaxed">
                Qaybtan waxaa loogu talagalay maamulka oo keliya. Fadlan ku soo gal cinwaanka Gmail-ka ee maamulka loo oggol yahay si aad u maamusho shaqooyinka iyo Diwaanka.
              </p>
            </div>

            {authError && (
              <p className="w-full text-sm font-semibold text-[#BA1A1A] bg-[#FFEEDE] px-4 py-2.5 rounded-lg">
                {authError}
              </p>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full pt-2">
              <button
                type="button"
                disabled={signingIn}
                onClick={onSignIn}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-11 rounded-lg bg-[#F59E0B] text-[#2A1700] text-sm font-semibold hover:opacity-95 disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" aria-hidden="true" />
                <span>
                  {signingIn
                    ? 'Waa la gelayaa...'
                    : 'Ku soo gal Gmail-ka Maamulka'}
                </span>
              </button>
              <button
                type="button"
                onClick={onExploreJobs}
                className="inline-flex items-center justify-center px-4 py-2.5 min-h-11 rounded-lg border border-[#C5C6CF] bg-white text-[#0F2547] text-sm font-semibold hover:bg-[#ECF0FF]"
              >
                Ku laabo Shaqooyinka
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="py-16 bg-[#F4F7FC] min-h-[70vh] flex items-center">
        <div className="max-w-lg mx-auto px-4 w-full">
          <div className="p-8 rounded-2xl bg-[#FDFCFF] border border-[#C5C6CF] flex flex-col items-center text-center gap-5">
            <div className="w-14 h-14 rounded-xl bg-[#FFEEDE] text-[#BA1A1A] flex items-center justify-center">
              <ShieldAlert className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-2">
              <h1 className="font-headline text-2xl font-bold text-[#0B1C30]">
                Ogolaansho Maamul Looma Hayo
              </h1>
              <p className="text-sm text-[#44474E] leading-relaxed">
                Cinwaanka Gmail-ka ah ee aad hadda ku jirto ({userEmail}) ma lahan ogolaanshaha maamulka. Kaliya hal Gmail oo gaar ah ayaa loo oggol yahay qaybta Maamulka iyo Diwaanka.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full pt-2">
              <button
                type="button"
                onClick={onSignOut}
                className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-11 rounded-lg bg-[#0F2547] text-white text-sm font-semibold hover:opacity-90"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Ka bax oo beddel Gmail</span>
              </button>
              <button
                type="button"
                onClick={onExploreJobs}
                className="inline-flex items-center justify-center px-4 py-2.5 min-h-11 rounded-lg border border-[#C5C6CF] bg-white text-[#0F2547] text-sm font-semibold hover:bg-[#ECF0FF]"
              >
                Shaqooyinka
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <div className="bg-[#F4F7FC] min-h-[75vh]">
      {/* Admin Navy Header Band */}
      <section className="bg-[#0F2547] text-white py-7 md:py-10">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 flex flex-col gap-5 md:gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FFEEDE] mb-1">
                <ShieldCheck className="w-4 h-4 text-[#F59E0B] shrink-0" aria-hidden="true" />
                <span className="break-all">Maamulka La Xaqiijiyay · {userEmail}</span>
              </div>
              <h1 className="font-headline text-2xl md:text-[28px] font-bold text-white">
                Xarunta Maamulka &amp; Diwaanka
              </h1>
              <p className="text-sm text-[#ECF0FF] mt-1">
                Ku dar ama wax ka beddel shaqooyinka iyo sawirrada, kana maamul Diwaanka dadka codsaday.
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={onRefreshDiwaanka}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg border border-[#38485D] bg-[#1C3053] text-white text-sm font-semibold hover:bg-[#27406B] transition-colors"
              >
                <RefreshCw className="w-4 h-4" aria-hidden="true" />
                <span>Cusbooneysii</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingJob(null);
                  setEditorOpen(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg bg-[#F59E0B] text-[#2A1700] text-sm font-semibold hover:opacity-95 transition-opacity"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Ku Dar Shaqo</span>
              </button>

              <button
                type="button"
                onClick={onSignOut}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg border border-[#38485D] bg-[#1C3053] text-white text-sm font-semibold hover:bg-[#27406B] transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Ka bax</span>
              </button>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#FDFCFF] text-[#0B1C30] flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-[#44474E]">
                  Shaqooyinka Furan
                </span>
                <p className="font-headline text-[28px] font-bold text-[#0F2547] tabular-nums">
                  {jobs.length}
                </p>
              </div>
              <Briefcase className="w-7 h-7 text-[#0F2547]" aria-hidden="true" />
            </div>

            <div className="p-4 rounded-xl bg-[#FDFCFF] text-[#0B1C30] flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-[#44474E]">
                  Diwaanka Codsiyada
                </span>
                <p className="font-headline text-[28px] font-bold text-[#0F2547] tabular-nums">
                  {applications.length}
                </p>
              </div>
              <Users className="w-7 h-7 text-[#0F2547]" aria-hidden="true" />
            </div>

            <div className="p-4 rounded-xl bg-[#FDFCFF] text-[#0B1C30] flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-[#44474E]">
                  Wareysi Sugayaasha
                </span>
                <p className="font-headline text-[28px] font-bold text-[#0F2547] tabular-nums">
                  {interviewCount}
                </p>
              </div>
              <CalendarCheck className="w-7 h-7 text-[#F59E0B]" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      {/* Main Admin Workspace */}
      <section className="py-10">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 flex flex-col gap-6">
          {actionNotice && (
            <div
              className={`flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-sm font-semibold ${
                actionNotice.type === 'error'
                  ? 'bg-[#FFEEDE] border-[#F6C8A0] text-[#BA1A1A]'
                  : 'bg-[#ECF0FF] border-[#C5C6CF] text-[#0F2547]'
              }`}
            >
              <div className="flex items-center gap-2">
                {actionNotice.type === 'error' ? (
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2
                    className="w-4 h-4 text-[#15803D] shrink-0"
                    aria-hidden="true"
                  />
                )}
                <span>{actionNotice.text}</span>
              </div>
              <button
                type="button"
                onClick={() => setActionNotice(null)}
                aria-label="Xir fariinta"
                className="opacity-80 hover:opacity-100 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Segmented Section Tabs */}
          <div
            className="grid grid-cols-3 sm:flex sm:flex-wrap items-center gap-2 border-b border-[#C5C6CF] pb-3"
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'diwaanka'}
              onClick={() => setActiveTab('diwaanka')}
              className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold tabular-nums transition-colors ${
                activeTab === 'diwaanka'
                  ? 'bg-[#0F2547] text-white'
                  : 'bg-[#FDFCFF] text-[#44474E] border border-[#C5C6CF] hover:text-[#0F2547]'
              }`}
            >
              <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Diwaanka ({applications.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'jobs'}
              onClick={() => setActiveTab('jobs')}
              className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold tabular-nums transition-colors ${
                activeTab === 'jobs'
                  ? 'bg-[#0F2547] text-white'
                  : 'bg-[#FDFCFF] text-[#44474E] border border-[#C5C6CF] hover:text-[#0F2547]'
              }`}
            >
              <Briefcase className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Shaqooyinka ({jobs.length})</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'telegram'}
              onClick={() => setActiveTab('telegram')}
              className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2.5 min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
                activeTab === 'telegram'
                  ? 'bg-[#0F2547] text-white'
                  : 'bg-[#FDFCFF] text-[#44474E] border border-[#C5C6CF] hover:text-[#0F2547]'
              }`}
            >
              <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Telegram Bot</span>
            </button>
          </div>

          {/* TAB 1: DIWAANKA DOCUMENT TABLE */}
          {activeTab === 'diwaanka' && (
            <div className="flex flex-col gap-4">
              {/* Filter & Download Toolbar */}
              <div className="p-4 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1">
                  <div className="relative flex items-center">
                    <Search
                      className="w-4 h-4 text-[#44474E] absolute left-3 pointer-events-none"
                      aria-hidden="true"
                    />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Raadi magac, goob, taleefan..."
                      aria-label="Raadi Diwaanka"
                      className="w-full pl-9 pr-3 py-2 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-white text-base sm:text-sm text-[#0B1C30] focus:border-[#0F2547] focus:outline-none"
                    />
                  </div>

                  <select
                    value={jobFilter}
                    onChange={(e) => setJobFilter(e.target.value)}
                    aria-label="Shaandhee shaqada"
                    className="w-full px-3 py-2 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-white text-base sm:text-sm text-[#0B1C30] focus:border-[#0F2547] focus:outline-none"
                  >
                    <option value="all">Dhammaan Shaqooyinka</option>
                    {jobs.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.title}
                      </option>
                    ))}
                  </select>

                  <select
                    value={statusFilter}
                    onChange={(e) =>
                      setStatusFilter(e.target.value as 'all' | ApplicationStatus)
                    }
                    aria-label="Shaandhee xaaladda"
                    className="w-full px-3 py-2 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-white text-base sm:text-sm text-[#0B1C30] focus:border-[#0F2547] focus:outline-none"
                  >
                    <option value="all">Dhammaan Xaaladaha</option>
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  disabled={filteredApplications.length === 0}
                  onClick={() => exportApplicationsCsv(filteredApplications)}
                  className="w-full lg:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 min-h-[44px] rounded-lg bg-[#0F2547] text-white text-sm font-semibold whitespace-nowrap shrink-0 hover:opacity-90 disabled:opacity-50"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Soo Deji Diwaanka (CSV)</span>
                </button>
              </div>

              {applicationsError && (
                <div className="p-4 rounded-xl bg-[#FFEEDE] border border-[#F6C8A0] text-[#BA1A1A] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-sm font-semibold">
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{applicationsError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={onRefreshDiwaanka}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg bg-[#0F2547] text-white text-xs font-semibold shrink-0 hover:opacity-90"
                  >
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Isku day mar kale</span>
                  </button>
                </div>
              )}

              {/* Mobile Diwaanka Applicant Cards */}
              <div className="md:hidden flex flex-col gap-3">
                {loadingApplications ? (
                  Array.from({ length: 3 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-44 rounded-xl bg-[#E9EEF7] animate-pulse"
                    />
                  ))
                ) : filteredApplications.length === 0 ? (
                  <div className="p-6 rounded-xl border border-[#C5C6CF] bg-[#FDFCFF] text-center text-sm text-[#44474E]">
                    {applicationsError
                      ? 'Diwaanka lama soo dejin karin. Fadlan riix "Isku day mar kale" ee kor ku xusan.'
                      : 'Weli wax codsi ah lagama helin Diwaanka. Marka dadku foomka shaqada soo buuxiyaan, xogtoodu waxay si toos ah ugu soo dhacaysaa halkan.'}
                  </div>
                ) : (
                  filteredApplications.map((app, index) => {
                    const waHref = buildWhatsAppHref(app.whatsapp || app.phone);
                    const telHref = buildTelHref(app.phone);
                    const isConfirmingDelete = confirmDeleteAppId === app.id;

                    return (
                      <article
                        key={app.id}
                        className="rounded-xl border border-[#C5C6CF] bg-[#FDFCFF] p-4 flex flex-col gap-3"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <span className="font-mono text-xs text-[#44474E] tabular-nums">
                              #{index + 1} · {app.submittedLabel}
                            </span>
                            <h3 className="font-title text-base font-bold text-[#0B1C30] mt-0.5 break-words">
                              {app.fullName}
                            </h3>
                            {app.email && (
                              <p className="text-xs text-[#44474E] break-all">
                                {app.email}
                              </p>
                            )}
                          </div>
                          <select
                            value={app.status}
                            aria-label={`Beddel xaaladda ${app.fullName}`}
                            onChange={(e) => {
                              void onUpdateApplicationStatus(
                                app.id,
                                e.target.value as ApplicationStatus
                              ).catch(() => {
                                setActionNotice({
                                  type: 'error',
                                  text: 'Xaaladda codsiga lama cusbooneysiin karin.',
                                });
                              });
                            }}
                            className="shrink-0 px-2.5 py-2 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-white text-xs font-semibold text-[#0B1C30] focus:border-[#0F2547] focus:outline-none"
                          >
                            {STATUS_OPTIONS.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="p-3 rounded-lg bg-[#F4F7FC] text-xs flex flex-col gap-1">
                          <p className="font-semibold text-[#0F2547]">
                            {app.jobTitle} · {app.companyName}
                          </p>
                          <p className="text-[#44474E]">
                            Goobta: <span className="font-semibold text-[#0B1C30]">{app.applicantLocation || app.city}</span>
                          </p>
                          <p className="text-[#44474E] line-clamp-2 mt-0.5">
                            {app.coverNote || 'Faahfaahin dheeraad ah laguma darin.'}
                          </p>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {waHref ? (
                            <a
                              href={waHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg bg-[#DCFCE7] text-[#14532D] active:bg-[#BBF7D0] text-xs font-semibold transition-colors tabular-nums"
                            >
                              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span className="truncate">WhatsApp</span>
                            </a>
                          ) : (
                            <span className="inline-flex items-center justify-center px-3 py-2 min-h-[44px] rounded-lg bg-[#F4F7FC] text-xs text-[#44474E]">
                              WhatsApp ma jiro
                            </span>
                          )}

                          {telHref ? (
                            <a
                              href={telHref}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg bg-[#ECF0FF] text-[#0F2547] active:bg-[#DCE4FF] text-xs font-semibold transition-colors tabular-nums"
                            >
                              <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span className="truncate">Wac: {app.phone}</span>
                            </a>
                          ) : (
                            <span className="inline-flex items-center justify-center px-3 py-2 min-h-[44px] rounded-lg bg-[#F4F7FC] text-xs text-[#44474E]">
                              Telefoon ma jiro
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6E8EF]">
                          <button
                            type="button"
                            onClick={() => setSelectedApplication(app)}
                            className="px-3 py-2 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-white text-xs font-semibold text-[#0F2547]"
                          >
                            Eeg xogta buuxda
                          </button>

                          {isConfirmingDelete ? (
                            <div className="flex items-center gap-2 text-xs">
                              <button
                                type="button"
                                onClick={() => {
                                  void onDeleteApplication(app.id)
                                    .then(() => setConfirmDeleteAppId(null))
                                    .catch(() => {
                                      setConfirmDeleteAppId(null);
                                      setActionNotice({
                                        type: 'error',
                                        text: 'Codsiga lama tirtiri karin hadda.',
                                      });
                                    });
                                }}
                                className="px-3 py-2 min-h-[44px] rounded-lg bg-[#BA1A1A] text-white font-semibold"
                              >
                                Haa, Tirtir
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteAppId(null)}
                                className="px-3 py-2 min-h-[44px] rounded-lg border border-[#C5C6CF] font-semibold text-[#44474E]"
                              >
                                Maya
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteAppId(app.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] rounded-lg text-xs font-semibold text-[#BA1A1A] hover:bg-[#FFEEDE]"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                              <span>Tirtir</span>
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              {/* Desktop Structured Document Table */}
              <div className="hidden md:block rounded-xl border border-[#C5C6CF] bg-[#FDFCFF] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="bg-[#F4F7FC] border-b border-[#C5C6CF] text-xs font-semibold text-[#44474E]">
                        <th className="py-3.5 px-4 whitespace-nowrap">#</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">
                          Magaca
                        </th>
                        <th className="py-3.5 px-4 whitespace-nowrap">
                          Shaqada Dalbaday
                        </th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Goobta</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">
                          Taleefanka &amp; WhatsApp
                        </th>
                        <th className="py-3.5 px-4 whitespace-nowrap">
                          Faahfaahin Kooban
                        </th>
                        <th className="py-3.5 px-4 whitespace-nowrap">
                          Taariikhda
                        </th>
                        <th className="py-3.5 px-4 whitespace-nowrap">
                          Xaaladda &amp; Hawlaha
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-[#E4E7F0]">
                      {loadingApplications ? (
                        Array.from({ length: 3 }).map((_, idx) => (
                          <tr key={idx}>
                            <td colSpan={8} className="py-5 px-4">
                              <div className="h-5 rounded bg-[#E9EEF7] animate-pulse w-full" />
                            </td>
                          </tr>
                        ))
                      ) : filteredApplications.length === 0 ? (
                        <tr>
                          <td
                            colSpan={8}
                            className="py-10 px-4 text-center text-sm text-[#44474E]"
                          >
                            {applicationsError
                              ? 'Diwaanka lama soo dejin karin. Fadlan riix "Isku day mar kale" ee kor ku xusan.'
                              : 'Weli wax codsi ah lagama helin Diwaanka. Marka dadku foomka shaqada soo buuxiyaan, xogtoodu waxay si toos ah ugu soo dhacaysaa jadwalkan.'}
                          </td>
                        </tr>
                      ) : (
                        filteredApplications.map((app, index) => {
                          const waHref = buildWhatsAppHref(
                            app.whatsapp || app.phone
                          );
                          const telHref = buildTelHref(app.phone);
                          const isConfirmingDelete =
                            confirmDeleteAppId === app.id;

                          return (
                            <tr
                              key={app.id}
                              className="hover:bg-[#F7F9FC] transition-colors align-top"
                            >
                              <td className="py-3.5 px-4 font-mono text-xs text-[#44474E] tabular-nums whitespace-nowrap">
                                {index + 1}
                              </td>

                              <td className="py-3.5 px-4 min-w-[190px]">
                                <p className="font-semibold text-[#0B1C30]">
                                  {app.fullName}
                                </p>
                                {app.email && (
                                  <p className="text-xs text-[#44474E] break-all mt-0.5">
                                    {app.email}
                                  </p>
                                )}
                              </td>

                              <td className="py-3.5 px-4 min-w-[190px]">
                                <p className="font-semibold text-[#0F2547]">
                                  {app.jobTitle}
                                </p>
                                <p className="text-xs text-[#44474E] mt-0.5">
                                  {app.companyName}
                                </p>
                              </td>

                              <td className="py-3.5 px-4 min-w-[130px] text-[#0B1C30]">
                                {app.applicantLocation || app.city}
                              </td>

                              <td className="py-3.5 px-4 min-w-[230px]">
                                <div className="flex flex-col gap-1.5">
                                  {waHref ? (
                                    <a
                                      href={waHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-9 rounded-lg bg-[#DCFCE7] text-[#14532D] hover:bg-[#BBF7D0] text-xs font-semibold whitespace-nowrap transition-colors tabular-nums"
                                    >
                                      <MessageCircle
                                        className="w-3.5 h-3.5 shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span>WhatsApp: {app.whatsapp || app.phone}</span>
                                    </a>
                                  ) : (
                                    <span className="text-xs text-[#44474E] tabular-nums">
                                      WhatsApp: {app.whatsapp || '—'}
                                    </span>
                                  )}

                                  {telHref ? (
                                    <a
                                      href={telHref}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-9 rounded-lg bg-[#ECF0FF] text-[#0F2547] hover:bg-[#DCE4FF] text-xs font-semibold whitespace-nowrap transition-colors tabular-nums"
                                    >
                                      <Phone
                                        className="w-3.5 h-3.5 shrink-0"
                                        aria-hidden="true"
                                      />
                                      <span>Wac: {app.phone}</span>
                                    </a>
                                  ) : (
                                    <span className="text-xs text-[#44474E] tabular-nums">
                                      Telefoon: {app.phone || '—'}
                                    </span>
                                  )}
                                </div>
                              </td>

                              <td className="py-3.5 px-4 min-w-[200px] max-w-[260px]">
                                <p className="text-xs text-[#44474E] line-clamp-2 leading-relaxed">
                                  {app.coverNote || 'Faahfaahin dheeraad ah laguma darin.'}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setSelectedApplication(app)}
                                  className="mt-1 text-xs font-semibold text-[#0F2547] hover:underline"
                                >
                                  Eeg xogta buuxda
                                </button>
                              </td>

                              <td className="py-3.5 px-4 text-xs text-[#44474E] whitespace-nowrap tabular-nums">
                                {app.submittedLabel}
                              </td>

                              <td className="py-3.5 px-4 min-w-[175px]">
                                <div className="flex flex-col gap-2">
                                  <select
                                    value={app.status}
                                    aria-label={`Beddel xaaladda ${app.fullName}`}
                                    onChange={(e) => {
                                      void onUpdateApplicationStatus(
                                        app.id,
                                        e.target.value as ApplicationStatus
                                      ).catch(() => {
                                        setActionNotice({
                                          type: 'error',
                                          text: 'Xaaladda codsiga lama cusbooneysiin karin.',
                                        });
                                      });
                                    }}
                                    className="w-full px-2.5 py-1.5 min-h-9 rounded-lg border border-[#C5C6CF] bg-white text-xs font-semibold text-[#0B1C30] focus:border-[#0F2547] focus:outline-none"
                                  >
                                    {STATUS_OPTIONS.map((st) => (
                                      <option key={st} value={st}>
                                        {st}
                                      </option>
                                    ))}
                                  </select>

                                  {isConfirmingDelete ? (
                                    <div className="flex items-center gap-2 text-xs">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          void onDeleteApplication(app.id)
                                            .then(() =>
                                              setConfirmDeleteAppId(null)
                                            )
                                            .catch(() => {
                                              setConfirmDeleteAppId(null);
                                              setActionNotice({
                                                type: 'error',
                                                text: 'Codsiga lama tirtiri karin hadda.',
                                              });
                                            });
                                        }}
                                        className="font-semibold text-[#BA1A1A] hover:underline"
                                      >
                                        Haa, Tirtir
                                      </button>
                                      <span className="text-[#C5C6CF]">·</span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setConfirmDeleteAppId(null)
                                        }
                                        className="font-semibold text-[#44474E] hover:underline"
                                      >
                                        Maya
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setConfirmDeleteAppId(app.id)
                                      }
                                      className="inline-flex items-center gap-1 self-start text-xs font-semibold text-[#44474E] hover:text-[#BA1A1A]"
                                    >
                                      <Trash2
                                        className="w-3.5 h-3.5"
                                        aria-hidden="true"
                                      />
                                      <span>Tirtir</span>
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: JOB MANAGEMENT (CRUD + IMAGES) */}
          {activeTab === 'jobs' && (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF]">
                <div>
                  <h2 className="font-title text-base font-semibold text-[#0B1C30]">
                    Dhammaan Shaqooyinka Ku Jira Bogga
                  </h2>
                  <p className="text-xs text-[#44474E]">
                    Ku dar shaqooyin cusub oo sawirro leh, wax ka beddel xogta, ama tirtir shaqooyinkii dhammaaday.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingJob(null);
                    setEditorOpen(true);
                  }}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#0F2547] text-white text-sm font-semibold hover:opacity-90"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Ku Dar Shaqo Cusub</span>
                </button>
              </div>

              {loadingJobs ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-36 rounded-xl bg-[#E9EEF7] animate-pulse"
                    />
                  ))}
                </div>
              ) : jobs.length === 0 ? (
                <div className="p-10 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] text-center flex flex-col items-center gap-3">
                  <p className="text-sm text-[#44474E]">
                    Weli shaqo furan laguma darin liiska.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingJob(null);
                      setEditorOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[44px] rounded-lg bg-[#F59E0B] text-[#2A1700] text-sm font-semibold"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Ku Dar Shaqadii Ugu Horreysay</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {jobs.map((job) => {
                    const confirming = confirmDeleteJobId === job.id;
                    return (
                      <article
                        key={job.id}
                        className="rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] overflow-hidden flex flex-col sm:flex-row"
                      >
                        <div className="sm:w-44 aspect-[16/9] sm:aspect-auto shrink-0 bg-[#E9EEF7]">
                          <AdminJobThumb
                            imageUrl={job.imageUrl}
                            alt={job.imageAlt}
                            companyName={job.companyName}
                          />
                        </div>

                        <div className="p-4 flex-1 flex flex-col justify-between gap-3 min-w-0">
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs text-[#44474E]">
                              <span className="font-semibold text-[#0F2547] truncate">
                                {job.companyName}
                              </span>
                              <span className="shrink-0">{job.city}</span>
                            </div>
                            <h3 className="font-title text-base font-bold text-[#0B1C30] mt-1 line-clamp-1">
                              {job.title}
                            </h3>
                            <p className="text-xs text-[#44474E] mt-1">
                              {job.category} · {job.employmentType}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E6E8EF]">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingJob(job);
                                setEditorOpen(true);
                              }}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-9 rounded-lg border border-[#C5C6CF] bg-white text-[#0F2547] text-xs font-semibold hover:bg-[#ECF0FF]"
                            >
                              <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Wax ka beddel</span>
                            </button>

                            <button
                              type="button"
                              disabled={publishingTelegramJobId === job.id}
                              onClick={() => void handlePublishJobToTelegram(job)}
                              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-9 rounded-lg border border-[#C5C6CF] bg-[#ECF0FF] text-[#0F2547] text-xs font-semibold hover:bg-[#DCE4FF] disabled:opacity-60"
                            >
                              <Send className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {publishingTelegramJobId === job.id
                                  ? 'Diraya...'
                                  : 'U dir Telegram'}
                              </span>
                            </button>

                            {confirming ? (
                              <div className="flex items-center gap-2 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    void onDeleteJob(job)
                                      .then(() => {
                                        setConfirmDeleteJobId(null);
                                        setActionNotice({
                                          type: 'success',
                                          text: `Shaqada "${job.title}" waa la tirtiray.`,
                                        });
                                      })
                                      .catch(() => {
                                        setConfirmDeleteJobId(null);
                                        setActionNotice({
                                          type: 'error',
                                          text: 'Shaqada lama tirtiri karin hadda.',
                                        });
                                      });
                                  }}
                                  className="px-3 py-2 min-h-[44px] sm:min-h-9 rounded-lg bg-[#BA1A1A] text-white font-semibold"
                                >
                                  Haa, Tirtir
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteJobId(null)}
                                  className="px-3 py-2 min-h-[44px] sm:min-h-9 rounded-lg border border-[#C5C6CF] text-[#44474E] font-semibold"
                                >
                                  Maya
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteJobId(job.id)}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[44px] sm:min-h-9 rounded-lg border border-[#C5C6CF] bg-white text-[#BA1A1A] text-xs font-semibold hover:bg-[#FFEEDE]"
                              >
                                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Tirtir</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TELEGRAM BOT INTEGRATION */}
          {activeTab === 'telegram' && <TelegramSettingsPanel />}
        </div>
      </section>

      {/* Job Create / Edit Modal */}
      <JobEditorModal
        isOpen={editorOpen}
        editingJob={editingJob}
        categorySuggestions={categorySuggestions}
        onClose={() => setEditorOpen(false)}
        onSave={async (input, editingId, uploadedMedia) => {
          const saved = await onSaveJob(input, editingId, uploadedMedia);
          setActionNotice({
            type: 'success',
            text: editingId
              ? `Shaqada "${saved.title}" waa la cusbooneysiiyay.`
              : `Shaqada cusub "${saved.title}" waa la daabacay.`,
          });
          return saved;
        }}
      />

      {/* Full Applicant Document Modal */}
      {selectedApplication && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="applicant-dossier-title"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B1C30]/60 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedApplication(null);
          }}
        >
          <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] p-5 sm:p-6 pb-safe flex flex-col gap-4 shadow-xl">
            <div className="sm:hidden w-10 h-1 rounded-full bg-[#C5C6CF] mx-auto -mb-1" />
            <div className="flex items-start justify-between gap-4 border-b border-[#D9DDE7] pb-3">
              <div>
                <span className="text-xs font-semibold text-[#0F2547]">
                  Xogta Buuxda ee Diwaanka
                </span>
                <h3
                  id="applicant-dossier-title"
                  className="font-headline text-xl font-bold text-[#0B1C30] mt-0.5"
                >
                  {selectedApplication.fullName}
                </h3>
                <p className="text-sm text-[#44474E]">
                  {selectedApplication.jobTitle} · {selectedApplication.companyName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApplication(null)}
                aria-label="Xir xogta codsadaha"
                className="w-11 h-11 rounded-lg border border-[#C5C6CF] flex items-center justify-center text-[#44474E] hover:text-[#0F2547] shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-lg bg-[#F4F7FC]">
                <dt className="text-xs font-semibold text-[#44474E]">Goobta</dt>
                <dd className="font-semibold text-[#0B1C30] mt-0.5">
                  {selectedApplication.applicantLocation || selectedApplication.city}
                </dd>
              </div>
              {selectedApplication.email && (
                <div className="p-3 rounded-lg bg-[#F4F7FC]">
                  <dt className="text-xs font-semibold text-[#44474E]">Iimaylka</dt>
                  <dd className="font-semibold text-[#0B1C30] mt-0.5 break-all">
                    {selectedApplication.email}
                  </dd>
                </div>
              )}
              <div className="p-3 rounded-lg bg-[#F4F7FC]">
                <dt className="text-xs font-semibold text-[#44474E]">
                  Lambarka Taleefanka
                </dt>
                <dd className="font-semibold text-[#0B1C30] mt-0.5 tabular-nums">
                  {selectedApplication.phone}
                </dd>
              </div>
              <div className="p-3 rounded-lg bg-[#F4F7FC]">
                <dt className="text-xs font-semibold text-[#44474E]">
                  Lambarka WhatsApp
                </dt>
                <dd className="font-semibold text-[#0B1C30] mt-0.5 tabular-nums">
                  {selectedApplication.whatsapp || selectedApplication.phone}
                </dd>
              </div>
            </dl>

            <div className="p-4 rounded-lg bg-[#F4F7FC] flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-[#44474E]">
                Faahfaahin kooban
              </span>
              <p className="text-sm text-[#0B1C30] leading-relaxed whitespace-pre-line">
                {selectedApplication.coverNote ||
                  'Codsaduhu ma soo qorin faahfaahin dheeraad ah.'}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pt-2">
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                {buildWhatsAppHref(
                  selectedApplication.whatsapp || selectedApplication.phone
                ) && (
                  <a
                    href={
                      buildWhatsAppHref(
                        selectedApplication.whatsapp ||
                          selectedApplication.phone
                      )!
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#15803D] text-white text-sm font-semibold hover:opacity-95"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                )}

                {buildTelHref(selectedApplication.phone) && (
                  <a
                    href={buildTelHref(selectedApplication.phone)!}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#0F2547] text-white text-sm font-semibold hover:opacity-95"
                  >
                    <Phone className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Wac</span>
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSelectedApplication(null)}
                className="px-4 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] text-sm font-semibold text-[#0F2547]"
              >
                Xir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

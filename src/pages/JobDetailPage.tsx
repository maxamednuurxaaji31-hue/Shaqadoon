import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Send,
  Star,
} from 'lucide-react';
import { useJobImageSrc } from '../hooks/useJobImageSrc';
import { JobListing, UserProfile } from '../types';

interface JobDetailPageProps {
  job: JobListing;
  profile: UserProfile;
  isSaved: boolean;
  onBack: () => void;
  onToggleSave: (job: JobListing) => void;
  onSubmitApplication: (payload: {
    job: JobListing;
    fullName: string;
    email: string;
    phone: string;
    applicantLocation: string;
    whatsapp: string;
    coverNote: string;
  }) => Promise<void>;
}

export function JobDetailPage({
  job,
  profile,
  isSaved,
  onBack,
  onToggleSave,
  onSubmitApplication,
}: JobDetailPageProps) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [applicantLocation, setApplicantLocation] = useState('');
  const [whatsapp, setWhatsapp] = useState(profile.phone);
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [imageFailed, setImageFailed] = useState(false);
  const resolvedImageSrc = useJobImageSrc(job.imageUrl);

  useEffect(() => {
    setFullName(profile.fullName);
    setEmail(profile.email);
    setPhone(profile.phone);
    setApplicantLocation('');
    setWhatsapp(profile.phone);
    setCoverNote('');
    setSubmitted(false);
    setErrorMsg(null);
    setImageFailed(false);
  }, [job.id, profile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (fullName.trim().length < 2) {
      setErrorMsg('Fadlan geli magacaaga oo buuxa.');
      return;
    }
    if (applicantLocation.trim().length < 2) {
      setErrorMsg('Fadlan geli goobta aad hadda joogto.');
      return;
    }
    if (phone.trim().length < 5) {
      setErrorMsg('Fadlan geli lambar telefoon sax ah.');
      return;
    }
    if (whatsapp.trim().length < 5) {
      setErrorMsg('Fadlan geli lambarkaaga WhatsApp oo sax ah.');
      return;
    }
    if (!email.includes('@') || email.trim().length < 5) {
      setErrorMsg('Fadlan geli iimayl sax ah.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitApplication({
        job,
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        applicantLocation: applicantLocation.trim(),
        whatsapp: whatsapp.trim(),
        coverNote: coverNote.trim(),
      });
      setSubmitted(true);
    } catch {
      setErrorMsg('Codsiga lama diri karin hadda. Fadlan isku day mar kale.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F4F7FC]">
      {/* Navy Header Band */}
      <section className="bg-[#0F2547] text-white py-8 md:py-10">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ECF0FF] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Ku laabo liiska shaqooyinka</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleSave(job)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-9 rounded-lg border border-[#38485D] bg-[#1C3053] text-white text-xs font-semibold hover:bg-[#27406B] transition-colors"
            >
              <Bookmark
                className={`w-4 h-4 ${isSaved ? 'fill-[#F59E0B] text-[#F59E0B]' : ''}`}
                aria-hidden="true"
              />
              <span>{isSaved ? 'Shaqadan waa la kaydiyay' : 'Kaydi Shaqadan'}</span>
            </button>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-xl bg-[#F59E0B] text-[#2A1700] flex items-center justify-center font-headline text-2xl font-bold shrink-0">
                {job.monogram}
              </div>
              <div className="flex flex-col gap-1">
                <h1 className="font-headline text-2xl md:text-[28px] font-bold text-white text-balance">
                  {job.title}
                </h1>
                <p className="text-base text-[#ECF0FF]">
                  {job.companyName} · {job.city} · {job.employmentType}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="px-4 py-2.5 rounded-lg bg-[#FDFCFF] text-[#0B1C30]">
                <span className="block text-xs font-semibold text-[#44474E]">
                  Mushaharka
                </span>
                <span className="font-mono text-[13px] font-medium text-[#0F2547] tabular-nums">
                  {job.salary}
                </span>
              </div>
              <div className="px-4 py-2.5 rounded-lg bg-[#FFEEDE] text-[#472A00]">
                <span className="block text-xs font-semibold">
                  Dhammaadka Codsiga
                </span>
                <span className="font-mono text-[13px] font-medium tabular-nums">
                  {job.deadline}
                </span>
              </div>
            </div>
          </div>

          <a
            href="#foomka-codsiga"
            className="lg:hidden inline-flex items-center justify-center gap-2 w-full px-5 py-3 min-h-[48px] rounded-xl bg-[#F59E0B] text-[#2A1700] text-sm font-semibold hover:opacity-95"
          >
            <span>Buuxi Foomka Codsiga</span>
            <Send className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* Detail Content + Application Form */}
      <section className="py-10">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left 7 Cols */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="rounded-2xl overflow-hidden border border-[#C5C6CF] bg-[#E9EEF7] aspect-[16/9]">
              {!imageFailed && resolvedImageSrc ? (
                <img
                  src={resolvedImageSrc}
                  alt={job.imageAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center bg-gradient-to-br from-[#1C3053] to-[#0F2547] text-white">
                  <Briefcase className="w-8 h-8 text-[#F59E0B]" aria-hidden="true" />
                  <p className="font-title text-base font-semibold">{job.companyName}</p>
                  <p className="text-xs text-[#ECF0FF]">{job.city}</p>
                </div>
              )}
            </div>

            <article className="p-6 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] flex flex-col gap-3">
              <h2 className="font-headline text-[22px] font-semibold text-[#0B1C30]">
                Ku saabsan shaqada
              </h2>
              <p className="text-base text-[#44474E] leading-relaxed max-w-prose">
                {job.summary}
              </p>
            </article>

            <article className="p-6 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] flex flex-col gap-3">
              <h2 className="font-headline text-[22px] font-semibold text-[#0B1C30]">
                Waajibaadka shaqada
              </h2>
              <ul className="flex flex-col gap-3 text-sm text-[#44474E]">
                {job.responsibilities.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-4 h-4 text-[#0F2547] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="p-6 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] flex flex-col gap-3">
              <h2 className="font-headline text-[22px] font-semibold text-[#0B1C30]">
                Shuruudaha laga rabo
              </h2>
              <ul className="flex flex-col gap-3 text-sm text-[#44474E]">
                {job.requirements.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <Star
                      className="w-4 h-4 text-[#F59E0B] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          {/* Right 5 Cols: Full Application Form */}
          <aside
            id="foomka-codsiga"
            className="lg:col-span-5 p-5 sm:p-6 rounded-2xl sm:rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] flex flex-col gap-4 scroll-mt-6"
          >
            <div className="flex flex-col gap-1 border-b border-[#C5C6CF] pb-4">
              <span className="text-xs font-semibold text-[#0F2547]">
                Foomka Codsiga Shaqada
              </span>
              <h2 className="font-headline text-[22px] font-semibold text-[#0B1C30]">
                Codso Shaqadan Hadda
              </h2>
              <p className="text-sm text-[#44474E]">
                Buuxi xogtaada hoose si toos ahna ugu dir {job.companyName}.
              </p>
            </div>

            {submitted ? (
              <div className="p-4 rounded-xl bg-[#ECF0FF] text-[#031B3D] flex flex-col gap-4">
                <div className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-5 h-5 text-[#15803D] mt-0.5 shrink-0"
                    aria-hidden="true"
                  />
                  <div className="flex flex-col gap-1">
                    <span className="text-sm font-semibold">
                      Codsigaaga waa la diray!
                    </span>
                    <span className="text-sm text-[#44474E]">
                      Xogtaada waxaa si rasmi ah loogu diiwaangeliyay Diwaanka. Maamulka shaqada ayaa kula soo xiriiri doona dhowaan.
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onBack}
                  className="w-full px-4 py-2.5 min-h-10 rounded-lg bg-[#0F2547] text-white text-sm font-semibold hover:opacity-90"
                >
                  Ku laabo Shaqooyinka
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                {errorMsg && (
                  <p className="text-sm font-semibold text-[#BA1A1A] bg-[#FFEEDE] px-3 py-2 rounded-lg">
                    {errorMsg}
                  </p>
                )}

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="detail-full-name"
                    className="text-sm font-semibold text-[#0B1C30]"
                  >
                    Magacaaga oo buuxa
                  </label>
                  <input
                    id="detail-full-name"
                    type="text"
                    required
                    maxLength={120}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Axmed Maxamed Cali"
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-[#FDFCFF] text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="detail-location"
                    className="text-sm font-semibold text-[#0B1C30]"
                  >
                    Goobta aad joogto
                  </label>
                  <input
                    id="detail-location"
                    type="text"
                    required
                    maxLength={100}
                    value={applicantLocation}
                    onChange={(e) => setApplicantLocation(e.target.value)}
                    placeholder="Tusaale: Muqdisho, Hodan ama Hargeysa"
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-[#FDFCFF] text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="detail-phone"
                      className="text-sm font-semibold text-[#0B1C30]"
                    >
                      Lambarka Taleefanka
                    </label>
                    <input
                      id="detail-phone"
                      type="tel"
                      inputMode="tel"
                      required
                      maxLength={32}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+252 61 500 0000"
                      className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-[#FDFCFF] text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="detail-whatsapp"
                      className="text-sm font-semibold text-[#0B1C30]"
                    >
                      Lambarka WhatsApp
                    </label>
                    <input
                      id="detail-whatsapp"
                      type="tel"
                      inputMode="tel"
                      required
                      maxLength={32}
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="+252 63 400 0000"
                      className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-[#FDFCFF] text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="detail-email"
                    className="text-sm font-semibold text-[#0B1C30]"
                  >
                    Iimaylka
                  </label>
                  <input
                    id="detail-email"
                    type="email"
                    inputMode="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="axmed@example.so"
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-[#FDFCFF] text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="detail-cover-note"
                    className="text-sm font-semibold text-[#0B1C30]"
                  >
                    Faahfaahin kooban
                  </label>
                  <textarea
                    id="detail-cover-note"
                    rows={3}
                    maxLength={1500}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Qor faahfaahin kooban oo ku saabsan khibraddaada iyo sababta aad ugu habboon tahay booskan..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5C6CF] bg-[#FDFCFF] text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-lg bg-[#F59E0B] text-[#2A1700] text-sm font-semibold hover:opacity-95 transition-opacity disabled:opacity-60"
                >
                  <span>
                    {submitting ? 'Waa la dirayaa...' : 'Dir Codsiga Shaqada'}
                  </span>
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            )}
          </aside>
        </div>
      </section>
    </div>
  );
}

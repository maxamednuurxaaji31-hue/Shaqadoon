import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { JobListing, UserProfile } from '../types';

interface QuickApplyModalProps {
  isOpen: boolean;
  job: JobListing | null;
  profile: UserProfile;
  onClose: () => void;
  onSubmitJobApply: (payload: {
    job: JobListing;
    fullName: string;
    email: string;
    phone: string;
    applicantLocation: string;
    whatsapp: string;
    coverNote: string;
  }) => Promise<void>;
}

export function QuickApplyModal({
  isOpen,
  job,
  profile,
  onClose,
  onSubmitJobApply,
}: QuickApplyModalProps) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [email, setEmail] = useState(profile.email);
  const [phone, setPhone] = useState(profile.phone);
  const [applicantLocation, setApplicantLocation] = useState('');
  const [whatsapp, setWhatsapp] = useState(profile.phone);
  const [coverNote, setCoverNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFullName(profile.fullName);
      setEmail(profile.email);
      setPhone(profile.phone);
      setApplicantLocation('');
      setWhatsapp(profile.phone);
      setCoverNote('');
      setSubmitted(false);
      setErrorMsg(null);
    }
  }, [isOpen, profile]);

  if (!isOpen || !job) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhone = phone.trim();
    const trimmedLocation = applicantLocation.trim();
    const trimmedWhatsapp = whatsapp.trim();

    if (trimmedName.length < 2) {
      setErrorMsg('Fadlan geli magacaaga oo buuxa.');
      return;
    }
    if (trimmedLocation.length < 2) {
      setErrorMsg('Fadlan geli goobta aad hadda joogto.');
      return;
    }
    if (trimmedPhone.length < 5) {
      setErrorMsg('Fadlan geli lambar telefoon sax ah.');
      return;
    }
    if (trimmedWhatsapp.length < 5) {
      setErrorMsg('Fadlan geli lambarkaaga WhatsApp oo sax ah.');
      return;
    }
    if (!trimmedEmail.includes('@') || trimmedEmail.length < 5) {
      setErrorMsg('Fadlan geli iimayl sax ah.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitJobApply({
        job,
        fullName: trimmedName,
        email: trimmedEmail,
        phone: trimmedPhone,
        applicantLocation: trimmedLocation,
        whatsapp: trimmedWhatsapp,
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
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-job-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B1C30]/60 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full sm:max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] px-5 pt-3 pb-6 sm:p-6 flex flex-col gap-4 shadow-xl pb-safe">
        {/* Mobile sheet drag handle */}
        <div
          aria-hidden="true"
          className="sm:hidden w-10 h-1.5 rounded-full bg-[#C5C6CF] mx-auto mb-1 shrink-0"
        />

        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="text-xs font-semibold text-[#0F2547]">
              Foomka Codsiga Shaqada
            </span>
            <h3
              id="modal-job-title"
              className="font-headline text-xl font-bold text-[#0B1C30] mt-0.5"
            >
              {job.title}
            </h3>
            <p className="text-sm text-[#44474E]">
              {job.companyName} · {job.city}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Xir foomka"
            className="min-w-[44px] min-h-[44px] sm:min-w-9 sm:min-h-9 rounded-lg border border-[#C5C6CF] flex items-center justify-center text-[#44474E] hover:text-[#0F2547] hover:bg-[#F4F7FC] transition-colors shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {submitted ? (
          <div className="p-4 rounded-xl bg-[#ECF0FF] text-[#031B3D] flex flex-col gap-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2
                className="w-5 h-5 text-[#15803D] shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div className="flex flex-col gap-1">
                <span className="text-sm font-semibold">
                  Codsigaaga si guul leh ayaa loo diray!
                </span>
                <span className="text-sm text-[#44474E]">
                  Xogtaada waxaa lagu kaydiyay Diwaanka. Maamulka shaqada ayaa kula soo xiriiri doona dhowaan.
                </span>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-lg bg-[#0F2547] text-white text-sm font-semibold hover:opacity-90"
              >
                Haye, Xir
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {errorMsg && (
              <p className="text-sm font-semibold text-[#BA1A1A] bg-[#FFEEDE] px-3 py-2.5 rounded-lg">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="quick-applicant-name"
                className="text-sm font-semibold text-[#0B1C30]"
              >
                Magacaaga oo buuxa
              </label>
              <input
                id="quick-applicant-name"
                type="text"
                required
                maxLength={120}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Tusaale: Axmed Maxamed Cali"
                className="w-full px-3.5 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-[#FDFCFF] text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="quick-applicant-location"
                className="text-sm font-semibold text-[#0B1C30]"
              >
                Goobta aad joogto
              </label>
              <input
                id="quick-applicant-location"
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
                  htmlFor="quick-applicant-phone"
                  className="text-sm font-semibold text-[#0B1C30]"
                >
                  Lambarka Taleefanka
                </label>
                <input
                  id="quick-applicant-phone"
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
                  htmlFor="quick-applicant-whatsapp"
                  className="text-sm font-semibold text-[#0B1C30]"
                >
                  Lambarka WhatsApp
                </label>
                <input
                  id="quick-applicant-whatsapp"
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
                htmlFor="quick-applicant-email-apply"
                className="text-sm font-semibold text-[#0B1C30]"
              >
                Iimaylka
              </label>
              <input
                id="quick-applicant-email-apply"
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
                htmlFor="quick-applicant-note"
                className="text-sm font-semibold text-[#0B1C30]"
              >
                Faahfaahin kooban
              </label>
              <textarea
                id="quick-applicant-note"
                rows={3}
                maxLength={1500}
                value={coverNote}
                onChange={(e) => setCoverNote(e.target.value)}
                placeholder="Qor faahfaahin kooban oo ku saabsan khibraddaada iyo sababta aad ugu habboon tahay booskan..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#C5C6CF] bg-[#FDFCFF] text-[#0B1C30] text-base sm:text-sm focus:border-[#0F2547] focus:outline-none"
              />
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-4 py-2.5 min-h-[44px] rounded-lg border border-[#C5C6CF] bg-[#FDFCFF] text-[#0F2547] text-sm font-semibold hover:bg-[#F4F7FC] transition-colors"
              >
                Ka Noqo
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-5 py-2.5 min-h-[44px] rounded-lg bg-[#F59E0B] text-[#2A1700] text-sm font-semibold hover:opacity-95 transition-opacity disabled:opacity-60"
              >
                {submitting ? 'Waa la dirayaa...' : 'Dir Codsiga'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

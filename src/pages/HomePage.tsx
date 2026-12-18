import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  Briefcase,
  Globe,
  MapPin,
  RotateCcw,
  Search,
  SearchX,
} from 'lucide-react';
import { useJobImageSrc } from '../hooks/useJobImageSrc';
import { JobCategory, JobListing } from '../types';

const HERO_IMAGE_URL =
  '/src/assets/images/hero_somali_workspace_1797572392548.jpg';

interface HomePageProps {
  jobs: JobListing[];
  savedJobIdSet: Set<string>;
  appliedJobIdSet: Set<string>;
  onSelectJob: (job: JobListing) => void;
  onQuickApply: (job: JobListing) => void;
  onToggleSave: (job: JobListing) => void;
}

const FILTER_CHIPS: { id: 'all' | JobCategory; label: string; isRemote?: boolean }[] = [
  { id: 'all', label: 'Dhammaan' },
  { id: 'IT', label: 'Farsamada IT' },
  { id: 'Maaliyadda', label: 'Maaliyadda' },
  { id: "Hay'adaha", label: "Hay'adaha (NGO)" },
  { id: 'Remote', label: 'Shaqo Fog', isRemote: true },
];

type SortMode = 'recent' | 'salary';

function parseMaxSalary(salary: string): number {
  const matches = salary.match(/\d[\d,]*/g);
  if (!matches || matches.length === 0) return 0;
  const values = matches.map((m) => Number(m.replace(/,/g, '')) || 0);
  return Math.max(...values);
}

function JobPhotoThumb({
  job,
  onSelect,
}: {
  job: JobListing;
  onSelect: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = useJobImageSrc(job.imageUrl);

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Eeg faahfaahinta ${job.title}`}
      className="block w-full aspect-[16/9] overflow-hidden bg-[#E9EEF7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2547] text-left"
    >
      {!failed && resolvedSrc ? (
        <img
          src={resolvedSrc}
          alt={job.imageAlt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center gap-2 p-5 text-center bg-gradient-to-br from-[#1C3053] to-[#0F2547] text-white">
          <Briefcase className="w-7 h-7 text-[#F59E0B]" aria-hidden="true" />
          <span className="font-title text-sm font-semibold text-white line-clamp-1">
            {job.companyName}
          </span>
          <span className="text-xs text-[#ECF0FF]">{job.city}</span>
        </div>
      )}
    </button>
  );
}

export function HomePage({
  jobs,
  savedJobIdSet,
  appliedJobIdSet,
  onSelectJob,
  onQuickApply,
  onToggleSave,
}: HomePageProps) {
  const [keyword, setKeyword] = useState('');
  const [city, setCity] = useState('all');
  const [activeCategory, setActiveCategory] = useState<'all' | JobCategory>('all');
  const [sortMode, setSortMode] = useState<SortMode>('recent');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const cityOptions = useMemo(() => {
    const base = ['Muqdisho', 'Hargeysa', 'Garoowe', 'Kismaayo', 'Remote'];
    const set = new Set(base);
    jobs.forEach((j) => {
      if (j.city.trim()) set.add(j.city.trim());
    });
    return Array.from(set);
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    const list = jobs.filter((job) => {
      const matchCat =
        activeCategory === 'all' || job.category === activeCategory;
      const matchCity = city === 'all' || job.city === city;
      const matchQuery =
        !q ||
        job.searchKeywords.toLowerCase().includes(q) ||
        job.title.toLowerCase().includes(q) ||
        job.companyName.toLowerCase().includes(q);
      return matchCat && matchCity && matchQuery;
    });

    if (sortMode === 'salary') {
      return [...list].sort(
        (a, b) => parseMaxSalary(b.salary) - parseMaxSalary(a.salary)
      );
    }
    return list;
  }, [jobs, activeCategory, city, keyword, sortMode]);

  const hasActiveFilters =
    activeCategory !== 'all' ||
    city !== 'all' ||
    keyword.trim().length > 0;

  const handleResetFilters = () => {
    setKeyword('');
    setCity('all');
    setActiveCategory('all');
    setSortMode('recent');
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const el = document.getElementById('shaqooyinka');
    el?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div>
      {/* Search-First Split Hero */}
      <section className="bg-[#0F2547] text-white py-7 md:py-12">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 grid grid-cols-1 lg:grid-cols-12 gap-7 md:gap-8 items-stretch">
          {/* Left 7 cols */}
          <div className="lg:col-span-7 flex flex-col justify-center gap-5 md:gap-6">
            <div className="flex flex-col gap-3 md:gap-4">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#FFEEDE]">
                <BadgeCheck className="w-4 h-4 text-[#F59E0B]" aria-hidden="true" />
                <span>340+ shaqo oo la hubiyay maanta</span>
              </div>

              <h1 className="font-display text-[28px] sm:text-[32px] md:text-[44px] leading-[1.15] tracking-tight font-bold text-white text-balance">
                Hel shaqada kuu qalanta, si fudud u codso.
              </h1>

              <p className="text-sm sm:text-base text-[#ECF0FF] max-w-prose leading-relaxed">
                Ka baar fursadaha shaqo ee ugu dambeeyay ee ka furan Muqdisho, Hargeysa, Garoowe, Kismaayo iyo shaqooyinka fog (Remote).
              </p>
            </div>

            {/* Search Bar */}
            <form
              onSubmit={handleSearchSubmit}
              role="search"
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full p-1.5 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF]"
            >
              <div className="flex items-center flex-1 px-3">
                <Search
                  className="w-5 h-5 text-[#44474E] mr-2.5 shrink-0"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  aria-label="Raadi magaca shaqada ama shirkadda"
                  placeholder="Raadi shaqo, xirfad, ama shirkad..."
                  className="w-full bg-transparent border-0 text-[#0B1C30] placeholder:text-[#44474E] text-base py-2.5 min-h-[44px] focus:outline-none"
                />
              </div>

              <div className="h-px sm:h-7 w-full sm:w-px bg-[#D9DDE7] sm:bg-[#C5C6CF]" />

              <div className="flex items-center px-3 sm:w-44">
                <MapPin
                  className="w-4 h-4 text-[#44474E] mr-1.5 shrink-0"
                  aria-hidden="true"
                />
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  aria-label="Dooro magaalada"
                  className="w-full bg-transparent border-0 text-[#0B1C30] text-base sm:text-sm font-medium py-2.5 min-h-[44px] focus:outline-none cursor-pointer"
                >
                  <option value="all">Dhammaan</option>
                  {cityOptions.map((c) => (
                    <option key={c} value={c}>
                      {c === 'Remote' ? 'Remote (Fog)' : c}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-lg bg-[#F59E0B] text-[#2A1700] text-sm font-semibold whitespace-nowrap shrink-0 hover:opacity-95 transition-opacity"
              >
                Raadi Shaqo
              </button>
            </form>

            {/* Interactive Filter Controls — horizontally swipeable on mobile */}
            <div
              className="flex overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-2 -mx-4 px-4 sm:mx-0 sm:px-0"
              role="group"
              aria-label="Shaandhaynta degdegga ah"
            >
              {FILTER_CHIPS.map((chip) => {
                const selected = activeCategory === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setActiveCategory(chip.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[44px] sm:min-h-9 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 ${
                      selected
                        ? 'bg-[#F59E0B] text-[#2A1700]'
                        : 'bg-[#1C3053] text-[#ECF0FF] hover:bg-[#27406B]'
                    }`}
                  >
                    {chip.isRemote && (
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right 5 cols: Editorial Photo + 3 Metrics */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-3">
            <div className="rounded-2xl overflow-hidden border border-[#27406B] bg-[#12253E] flex-1 min-h-[190px] md:min-h-[280px]">
              {!heroImgFailed ? (
                <img
                  src={HERO_IMAGE_URL}
                  alt="Xirfadle Soomaaliyeed oo ku shaqaynaya kombiyuutar xafiis casri ah"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full max-h-[320px] object-cover"
                />
              ) : (
                <div className="w-full h-full min-h-[260px] flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#1C3053] to-[#0F2547]">
                  <Briefcase
                    className="w-10 h-10 text-[#F59E0B] mb-3"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-semibold text-white">
                    Xarumaha Shaqada ee Soomaaliya
                  </p>
                  <p className="text-xs text-[#ECF0FF] mt-1">
                    Muqdisho · Hargeysa · Garoowe · Kismaayo
                  </p>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5">
              <div className="p-3.5 rounded-xl bg-[#FDFCFF] text-[#0B1C30] flex flex-col gap-0.5">
                <span className="font-headline text-lg font-bold text-[#0F2547] tabular-nums">
                  340+
                </span>
                <span className="text-xs font-semibold text-[#44474E]">
                  Shaqo Furan
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FDFCFF] text-[#0B1C30] flex flex-col gap-0.5">
                <span className="font-headline text-lg font-bold text-[#0F2547] tabular-nums">
                  85+
                </span>
                <span className="text-xs font-semibold text-[#44474E]">
                  Shirkadood
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-[#FFEEDE] text-[#472A00] flex flex-col gap-0.5">
                <span className="font-headline text-lg font-bold tabular-nums">
                  24 saac
                </span>
                <span className="text-xs font-semibold">Jawaab Degdeg ah</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Job Directory */}
      <section id="shaqooyinka" className="py-12 md:py-14 bg-[#F7F9FC]">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 flex flex-col gap-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#D9DDE7]">
            <div className="flex flex-col gap-1.5">
              <h2 className="font-headline text-[28px] md:text-[32px] font-bold tracking-tight text-[#0B1C30] text-balance">
                Shaqooyinka Ugu Dambeeyay
              </h2>
              <p className="text-sm text-[#44474E] tabular-nums">
                Waxaa la helay {filteredJobs.length} shaqo oo furan — ka eeg goobta shaqada, mushaharka, iyo waqtiga dhammaadka
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div
                className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#E9EEF7]"
                role="group"
                aria-label="Kala hormari shaqooyinka"
              >
                <button
                  type="button"
                  aria-pressed={sortMode === 'recent'}
                  onClick={() => setSortMode('recent')}
                  className={`px-3 py-1.5 min-h-8 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    sortMode === 'recent'
                      ? 'bg-white text-[#0F2547] shadow-xs'
                      : 'text-[#44474E] hover:text-[#0B1C30]'
                  }`}
                >
                  Ugu Cusub
                </button>
                <button
                  type="button"
                  aria-pressed={sortMode === 'salary'}
                  onClick={() => setSortMode('salary')}
                  className={`px-3 py-1.5 min-h-8 rounded-md text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    sortMode === 'salary'
                      ? 'bg-white text-[#0F2547] shadow-xs'
                      : 'text-[#44474E] hover:text-[#0B1C30]'
                  }`}
                >
                  Mushaharka Sare
                </button>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-9 rounded-lg border border-[#C5C6CF] bg-white text-[#0F2547] text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-[#ECF0FF] transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Muuji Dhammaan</span>
                </button>
              )}
            </div>
          </div>

          {filteredJobs.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
              {filteredJobs.map((job) => {
                const isSaved = savedJobIdSet.has(job.id);
                const isApplied = appliedJobIdSet.has(job.id);

                return (
                  <article
                    key={job.id}
                    className="group h-full flex flex-col justify-between rounded-2xl overflow-hidden bg-white border border-[#D4D8E2] hover:border-[#0F2547] hover:shadow-[0_12px_30px_-14px_rgba(15,37,71,0.18)] transition-all duration-200"
                  >
                    <div>
                      <JobPhotoThumb
                        job={job}
                        onSelect={() => onSelectJob(job)}
                      />

                      <div className="p-6 pb-4 flex flex-col gap-3">
                        {/* Company & Location Row */}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center font-headline text-xs font-bold shrink-0 ${
                                job.monogramVariant === 'solid'
                                  ? 'bg-[#0F2547] text-white'
                                  : 'bg-[#ECF0FF] text-[#031B3D]'
                              }`}
                            >
                              {job.monogram}
                            </div>
                            <div className="flex items-center gap-1.5 text-xs text-[#44474E] min-w-0">
                              <span className="font-semibold text-[#0F2547] truncate">
                                {job.companyName}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="shrink-0">{job.city}</span>
                            </div>
                          </div>

                          {job.tagLabel && (
                            <span className="text-xs font-semibold text-[#B45309] shrink-0">
                              {job.tagLabel}
                            </span>
                          )}
                        </div>

                        {/* Title */}
                        <button
                          type="button"
                          onClick={() => onSelectJob(job)}
                          className="text-left font-title text-[19px] leading-snug font-bold text-[#0B1C30] hover:text-[#0F2547] hover:underline transition-colors text-balance"
                        >
                          {job.title}
                        </button>

                        {/* Role Excerpt */}
                        <p className="text-sm text-[#44474E] leading-relaxed line-clamp-2">
                          {job.summary}
                        </p>

                        {/* Unboxed Salary & Schedule Metadata */}
                        <div className="pt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#44474E] tabular-nums">
                          <span className="font-mono text-[13px] font-semibold text-[#0F2547]">
                            {job.salary}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{job.employmentType}</span>
                          <span aria-hidden="true">·</span>
                          <span>Dhammaadka: {job.deadline}</span>
                        </div>
                      </div>
                    </div>

                    <footer className="px-5 sm:px-6 py-3.5 sm:py-4 border-t border-[#E6E8EF] bg-[#FCFDFE] flex items-center justify-between gap-2">
                      <div className="flex items-center gap-3 sm:gap-4">
                        <button
                          type="button"
                          onClick={() => onToggleSave(job)}
                          aria-label={
                            isSaved
                              ? `Ka saar ${job.title}`
                              : `Kaydi ${job.title}`
                          }
                          className={`inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-9 px-1 text-xs font-semibold transition-colors ${
                            isSaved
                              ? 'text-[#0F2547]'
                              : 'text-[#44474E] hover:text-[#0F2547]'
                          }`}
                        >
                          <Bookmark
                            className={`w-4 h-4 ${
                              isSaved ? 'fill-[#0F2547] text-[#0F2547]' : ''
                            }`}
                            aria-hidden="true"
                          />
                          <span>{isSaved ? 'La kaydiyay' : 'Kaydi'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectJob(job)}
                          className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-9 px-1 text-xs font-semibold text-[#0F2547] hover:underline whitespace-nowrap shrink-0"
                        >
                          <span>Faahfaahin</span>
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onQuickApply(job)}
                        className={`inline-flex items-center justify-center px-4 py-2 min-h-[44px] sm:min-h-10 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-opacity ${
                          isApplied
                            ? 'bg-[#ECF0FF] text-[#031B3D] hover:opacity-90'
                            : 'bg-[#0F2547] text-white hover:opacity-90'
                        }`}
                      >
                        {isApplied ? 'Codso Mar Kale' : 'Codso Hadda'}
                      </button>
                    </footer>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="p-10 rounded-2xl bg-white border border-[#D4D8E2] text-center flex flex-col items-center gap-3">
              <SearchX
                className="w-9 h-9 text-[#0F2547]"
                aria-hidden="true"
              />
              <h3 className="font-title text-lg font-semibold text-[#0B1C30]">
                Wax shaqo ah lagama helin raadintaada
              </h3>
              <p className="text-sm text-[#44474E] max-w-md">
                Isku day erey kale ama dib u celi shaandhaynta si aad u aragto dhammaan shaqooyinka furan.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center justify-center px-5 py-2.5 min-h-10 rounded-lg bg-[#0F2547] text-white text-sm font-semibold hover:opacity-90"
              >
                Muuji Dhammaan Shaqooyinka
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

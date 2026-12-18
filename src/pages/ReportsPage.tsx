import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileBarChart2,
  TrendingUp,
} from 'lucide-react';
import {
  CITY_SALARY_BENCHMARKS,
  MARKET_REPORTS_DATA,
} from '../data/shaqadoonData';
import { MarketReport, ReportCategory } from '../types';

interface ReportsPageProps {
  onExploreJobs: () => void;
}

const REPORT_FILTERS: { id: 'all' | ReportCategory; label: string }[] = [
  { id: 'all', label: 'Dhammaan' },
  { id: 'Tiknoolajiyadda', label: 'Tiknoolajiyadda' },
  { id: 'Dhaqaalaha', label: 'Dhaqaalaha' },
  { id: "Hay'adaha", label: "Hay'adaha" },
  { id: 'Shaqo Fog', label: 'Shaqo Fog' },
];

export function ReportsPage({ onExploreJobs }: ReportsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'all' | ReportCategory>(
    'all'
  );
  const [activeReport, setActiveReport] = useState<MarketReport | null>(null);

  const filteredReports = useMemo(() => {
    if (selectedCategory === 'all') return MARKET_REPORTS_DATA;
    return MARKET_REPORTS_DATA.filter((r) => r.category === selectedCategory);
  }, [selectedCategory]);

  if (activeReport) {
    return (
      <div className="bg-[#F4F7FC]">
        <section className="bg-[#0F2547] text-white py-7 md:py-10">
          <div className="max-w-[1280px] mx-auto px-4 md:px-6 flex flex-col gap-4">
            <button
              type="button"
              onClick={() => setActiveReport(null)}
              className="inline-flex items-center gap-1.5 self-start min-h-[44px] pr-3 text-sm sm:text-xs font-semibold text-[#ECF0FF] hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Ku laabo dhammaan warbixinada</span>
            </button>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#FFEEDE]">
              <span>{activeReport.category}</span>
              <span aria-hidden="true">·</span>
              <span>{activeReport.publishedDate}</span>
              <span aria-hidden="true">·</span>
              <span>{activeReport.readTime} akhris</span>
              <span aria-hidden="true">·</span>
              <span>{activeReport.cityFocus}</span>
            </div>

            <h1 className="font-headline text-2xl md:text-[32px] leading-tight font-bold text-white max-w-3xl text-balance">
              {activeReport.title}
            </h1>
          </div>
        </section>

        <section className="py-10">
          <div className="max-w-[1280px] mx-auto px-4 md:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <article className="lg:col-span-8 p-6 md:p-8 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] flex flex-col gap-5">
              <p className="text-base md:text-lg font-semibold text-[#0B1C30] leading-relaxed">
                {activeReport.summary}
              </p>

              <div className="border-t border-[#C5C6CF] pt-5 flex flex-col gap-4">
                {activeReport.bodyParagraphs.map((paragraph, idx) => (
                  <p
                    key={idx}
                    className="text-base text-[#44474E] leading-relaxed max-w-prose"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </article>

            <aside className="lg:col-span-4 p-6 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] flex flex-col gap-4">
              <h2 className="font-headline text-lg font-semibold text-[#0B1C30] border-b border-[#C5C6CF] pb-3">
                Qodobada Ugu Muhiimsan
              </h2>
              <ul className="flex flex-col gap-3 text-sm text-[#44474E]">
                {activeReport.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-4 h-4 text-[#0F2547] mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={onExploreJobs}
                className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-lg bg-[#F59E0B] text-[#2A1700] text-sm font-semibold hover:opacity-95 transition-opacity"
              >
                <span>Raadi Shaqooyinka Furan</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </aside>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="bg-[#F4F7FC]">
      {/* Navy Header Band */}
      <section className="bg-[#0F2547] text-white py-7 md:py-10">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 flex flex-col gap-5 md:gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="font-headline text-[28px] md:text-[34px] font-bold text-white text-balance">
              Warbixinada &amp; Falanqeynta Suuqa Shaqada
            </h1>
            <p className="text-base text-[#ECF0FF] max-w-prose">
              Xogta dhabta ah ee mushaharka, isbeddellada shaqaaleynta, iyo fursadaha xirfadeed ee ka jira magaalooyinka Soomaaliya.
            </p>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-xl bg-[#FDFCFF] text-[#0B1C30] flex flex-col gap-0.5">
              <span className="font-headline text-xl font-bold text-[#0F2547] tabular-nums">
                340+
              </span>
              <span className="text-xs font-semibold text-[#44474E]">
                Shaqo Furan Bishan
              </span>
            </div>
            <div className="p-4 rounded-xl bg-[#FDFCFF] text-[#0B1C30] flex flex-col gap-0.5">
              <span className="font-headline text-xl font-bold text-[#0F2547] tabular-nums">
                +18%
              </span>
              <span className="text-xs font-semibold text-[#44474E]">
                Kororka Qeybta IT
              </span>
            </div>
            <div className="p-4 rounded-xl bg-[#FDFCFF] text-[#0B1C30] flex flex-col gap-0.5">
              <span className="font-mono text-xl font-bold text-[#0F2547] tabular-nums">
                $1,420
              </span>
              <span className="text-xs font-semibold text-[#44474E]">
                Celceliska Mushaharka
              </span>
            </div>
            <div className="p-4 rounded-xl bg-[#FFEEDE] text-[#472A00] flex flex-col gap-0.5">
              <span className="font-headline text-xl font-bold tabular-nums">
                4 Warbixin
              </span>
              <span className="text-xs font-semibold">
                Falanqeyn La Hubiyay
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Market Reports List */}
      <section className="py-8 md:py-12">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 flex flex-col gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <FileBarChart2
                className="w-5 h-5 text-[#0F2547]"
                aria-hidden="true"
              />
              <h2 className="font-headline text-xl sm:text-[22px] font-semibold text-[#0B1C30]">
                Warbixinada Ugu Dambeeyay
              </h2>
            </div>

            <div
              className="flex overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-2 -mx-4 px-4 sm:mx-0 sm:px-0"
              role="group"
              aria-label="Shaandhaynta warbixinada"
            >
              {REPORT_FILTERS.map((filter) => {
                const selected = selectedCategory === filter.id;
                return (
                  <button
                    key={filter.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedCategory(filter.id)}
                    className={`px-3.5 py-2 min-h-[44px] sm:min-h-9 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      selected
                        ? 'bg-[#0F2547] text-white'
                        : 'bg-[#FDFCFF] text-[#44474E] border border-[#C5C6CF] hover:text-[#0F2547]'
                    }`}
                  >
                    {filter.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {filteredReports.map((report) => (
              <article
                key={report.id}
                className="h-full flex flex-col justify-between gap-4 p-5 sm:p-6 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] hover:border-[#0F2547] transition-colors"
              >
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#44474E]">
                    <span className="font-semibold text-[#0F2547]">
                      {report.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{report.publishedDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{report.readTime}</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setActiveReport(report)}
                    className="text-left font-headline text-xl font-bold text-[#0B1C30] hover:text-[#0F2547] hover:underline transition-colors"
                  >
                    {report.title}
                  </button>

                  <p className="text-sm text-[#44474E] leading-relaxed">
                    {report.summary}
                  </p>
                </div>

                <footer className="flex items-center justify-between gap-3 pt-3.5 border-t border-[#C5C6CF]">
                  <span className="text-xs font-semibold text-[#44474E]">
                    {report.cityFocus}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveReport(report)}
                    className="inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-0 pl-2 text-sm font-semibold text-[#0F2547] hover:underline"
                  >
                    <span>Akhri Warbixinta</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </footer>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* City Salary & Hiring Benchmark Table */}
      <section className="pb-12">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 flex flex-col gap-4">
          <div className="flex items-center gap-2.5">
            <TrendingUp
              className="w-5 h-5 text-[#0F2547]"
              aria-hidden="true"
            />
            <h2 className="font-headline text-[22px] font-semibold text-[#0B1C30]">
              Isbarbardhigga Mushaharka &amp; Fursadaha Magaalooyinka
            </h2>
          </div>

          <div className="md:hidden flex flex-col gap-3">
            {CITY_SALARY_BENCHMARKS.map((row) => (
              <div
                key={row.city}
                className="p-4 rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] flex flex-col gap-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-title text-base font-bold text-[#0B1C30]">
                    {row.city}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#15803D] tabular-nums">
                    {row.growthLabel}
                  </span>
                </div>
                <p className="text-xs text-[#44474E]">
                  Qeybta Ugu Badan: <span className="font-semibold text-[#0B1C30]">{row.topSector}</span>
                </p>
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#E6E8EF] text-xs">
                  <div>
                    <span className="text-[#44474E] block">Celceliska Mushaharka</span>
                    <span className="font-mono font-semibold text-[#0F2547] tabular-nums">
                      {row.avgSalary}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[#44474E] block">Shaqooyinka Furan</span>
                    <span className="font-mono font-semibold text-[#0B1C30] tabular-nums">
                      {row.openRoles}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="hidden md:block rounded-xl bg-[#FDFCFF] border border-[#C5C6CF] overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#C5C6CF] bg-[#F4F7FC] text-xs font-semibold text-[#44474E]">
                  <th className="py-3.5 px-5">Magaalada</th>
                  <th className="py-3.5 px-5">Qeybta Ugu Badan</th>
                  <th className="py-3.5 px-5">Celceliska Mushaharka</th>
                  <th className="py-3.5 px-5">Kororka Sanadka</th>
                  <th className="py-3.5 px-5 text-right">Shaqooyinka Furan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#C5C6CF] text-sm">
                {CITY_SALARY_BENCHMARKS.map((row) => (
                  <tr
                    key={row.city}
                    className="hover:bg-[#F4F7FC] transition-colors"
                  >
                    <td className="py-3.5 px-5 font-semibold text-[#0B1C30]">
                      {row.city}
                    </td>
                    <td className="py-3.5 px-5 text-[#44474E]">
                      {row.topSector}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-[13px] font-medium text-[#0F2547] tabular-nums">
                      {row.avgSalary}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-[13px] font-semibold text-[#15803D] tabular-nums">
                      {row.growthLabel}
                    </td>
                    <td className="py-3.5 px-5 font-mono text-[13px] font-medium text-[#0B1C30] text-right tabular-nums">
                      {row.openRoles}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

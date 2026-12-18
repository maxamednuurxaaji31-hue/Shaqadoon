export type PageView = 'home' | 'detail' | 'reports' | 'admin';

export type JobCategory = 'IT' | 'Maaliyadda' | "Hay'adaha" | 'Saadka' | 'Remote';

export type EmploymentType = 'Waqti Buuxa' | 'Qandaraas' | 'Remote';

export type ApplicationStatus = 'La helay' | 'La eegayaa' | 'Wareysi' | 'La noqday';

export interface JobListing {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
  monogram: string;
  monogramVariant: 'solid' | 'soft';
  category: JobCategory;
  city: string;
  employmentType: EmploymentType;
  tagLabel?: string;
  salary: string;
  deadline: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  imageUrl: string;
  imageAlt: string;
  searchKeywords: string;
}

export interface JobFormInput {
  title: string;
  companyName: string;
  category: JobCategory;
  city: string;
  employmentType: EmploymentType;
  tagLabel: string;
  salary: string;
  deadline: string;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  imageUrl: string;
  imageAlt: string;
}

export interface CompanyInfo {
  id: string;
  name: string;
  monogram: string;
  monogramVariant: 'solid' | 'soft';
  sector: string;
  city: string;
  description: string;
  openCount: number;
  featuredJobId: string;
}

export interface CvTip {
  id: string;
  number: string;
  title: string;
  description: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
}

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  phone: string;
  defaultCvName: string;
  cvChecklist: string[];
}

export interface JobApplication {
  id: string;
  ownerId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  city: string;
  fullName: string;
  email: string;
  phone: string;
  applicantLocation: string;
  whatsapp: string;
  cvFileName: string;
  coverNote: string;
  status: ApplicationStatus;
  submittedLabel: string;
}

export interface SavedJob {
  id: string;
  ownerId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  city: string;
  salary: string;
}

export type ReportCategory =
  | 'Tiknoolajiyadda'
  | 'Dhaqaalaha'
  | "Hay'adaha"
  | 'Shaqo Fog';

export interface MarketReport {
  id: string;
  title: string;
  category: ReportCategory;
  publishedDate: string;
  readTime: string;
  cityFocus: string;
  summary: string;
  highlights: string[];
  bodyParagraphs: string[];
}

export interface CitySalaryBenchmark {
  city: string;
  topSector: string;
  avgSalary: string;
  growthLabel: string;
  openRoles: number;
}

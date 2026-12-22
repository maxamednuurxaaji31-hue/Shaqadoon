import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore/lite';
import { useAuth } from '../context/AuthContext';
import { DEFAULT_CHECKLIST_IDS, JOBS_DATA } from '../data/shaqadoonData';
import {
  db,
  handleFirestoreError,
  isTransientNetworkError,
  OperationType,
} from '../firebase';
import {
  ApplicationStatus,
  JobApplication,
  JobFormInput,
  JobListing,
  SavedJob,
  UserProfile,
} from '../types';
import {
  BUILT_IN_JOB_PHOTOS,
  CompressedJobImage,
  isSafeJobImageUrl,
  isVerifiedAdmin,
} from '../utils/adminAndMedia';
import { primeJobMediaCache } from './useJobImageSrc';

const LOCAL_SAVED_KEY = 'shaqadoon_local_saved_jobs_v1';
const LOCAL_APPLIED_IDS_KEY = 'shaqadoon_local_applied_ids_v1';

const DEFAULT_LOCAL_SAVED: SavedJob[] = [
  {
    id: 'local_job-accountant-salaam',
    ownerId: 'local',
    jobId: 'job-accountant-salaam',
    jobTitle: 'Madaxa Xisaabaadka (Senior Accountant)',
    companyName: 'Salaam Somali Bank',
    city: 'Muqdisho',
  },
];

function clampStr(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

function slugifyId(input: string, fallback = 'item'): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return cleaned || fallback;
}

function makeMonogram(companyName: string): string {
  const words = companyName
    .trim()
    .split(/\s+/)
    .filter((w) => /^[a-zA-Z0-9]/.test(w));
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase().slice(0, 3);
  }
  return (companyName.trim().slice(0, 2) || 'SH').toUpperCase();
}

function readLocalStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalStorage<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota restrictions
  }
}

function formatDateLabel(date: Date): string {
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ogs',
    'Sib',
    'Okt',
    'Nof',
    'Dis',
  ];
  return `${date.getDate()} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

async function withNetworkRetry<T>(operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    if (!isTransientNetworkError(error)) {
      throw error;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw error;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 1200));
    return operation();
  }
}

function mapDocToJobListing(id: string, d: Record<string, unknown>): JobListing {
  const responsibilities = Array.isArray(d.responsibilities)
    ? d.responsibilities.map(String).filter(Boolean)
    : [];
  const requirements = Array.isArray(d.requirements)
    ? d.requirements.map(String).filter(Boolean)
    : [];

  return {
    id,
    title: String(d.title || ''),
    companyId: String(d.companyId || slugifyId(String(d.companyName || 'company'))),
    companyName: String(d.companyName || ''),
    monogram: String(d.monogram || 'SH'),
    monogramVariant: d.monogramVariant === 'soft' ? 'soft' : 'solid',
    category: String(d.category || 'Guud'),
    city: String(d.city || ''),
    employmentType: (d.employmentType as JobListing['employmentType']) || 'Waqti Buuxa',
    summary: String(d.summary || ''),
    responsibilities:
      responsibilities.length > 0 ? responsibilities : ['Fulinta waajibaadka booskan.'],
    requirements:
      requirements.length > 0 ? requirements : ['Khibrad la xiriirta shaqadan.'],
    imageUrl: String(d.imageUrl || BUILT_IN_JOB_PHOTOS[0].url),
    imageAlt: String(d.imageAlt || d.title || 'Sawirka goobta shaqada'),
    searchKeywords: String(d.searchKeywords || ''),
  };
}

export interface SubmitApplicationInput {
  job: JobListing;
  fullName: string;
  email?: string;
  phone: string;
  applicantLocation: string;
  whatsapp: string;
  cvFileName?: string;
  coverNote?: string;
}

export function useShaqadoonStore() {
  const { user, authReady } = useAuth();
  const uid = user?.uid ?? null;
  const isVerifiedSignedIn = Boolean(user && user.emailVerified);
  const isAdmin = isVerifiedAdmin(user);

  const [jobs, setJobs] = useState<JobListing[]>(JOBS_DATA);
  const [loadingJobs, setLoadingJobs] = useState(true);

  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loadingApplications, setLoadingApplications] = useState(false);
  const [applicationsError, setApplicationsError] = useState<string | null>(null);
  const jobsLoadFailedRef = useRef(false);

  const [savedJobs, setSavedJobs] = useState<SavedJob[]>(() =>
    readLocalStorage<SavedJob[]>(LOCAL_SAVED_KEY, DEFAULT_LOCAL_SAVED)
  );
  const [appliedJobIds, setAppliedJobIds] = useState<string[]>(() =>
    readLocalStorage<string[]>(LOCAL_APPLIED_IDS_KEY, [])
  );

  const profile = useMemo<UserProfile>(
    () => ({
      uid: uid || 'guest',
      fullName: user?.displayName || '',
      email: user?.email || '',
      phone: '',
      defaultCvName: '',
      cvChecklist: DEFAULT_CHECKLIST_IDS,
    }),
    [uid, user?.displayName, user?.email]
  );

  const seededCatalogRef = useRef(false);

  const loadJobsFromFirestore = useCallback(async () => {
    setLoadingJobs(true);
    try {
      const jobsQuery = query(collection(db, 'jobs'), limit(50));
      const jobsSnap = await withNetworkRetry(() => getDocs(jobsQuery));
      jobsLoadFailedRef.current = false;

      if (jobsSnap.docs.length > 0) {
        const sorted = [...jobsSnap.docs]
          .sort((a, b) => {
            const ta = a.data().createdAt?.toMillis?.() ?? 0;
            const tb = b.data().createdAt?.toMillis?.() ?? 0;
            return tb - ta;
          })
          .map((docSnap) => mapDocToJobListing(docSnap.id, docSnap.data()));
        setJobs(sorted);
        return;
      }

      const catalogSnap = await withNetworkRetry(() =>
        getDoc(doc(db, 'meta', 'catalog'))
      );
      if (catalogSnap.exists()) {
        setJobs([]);
        return;
      }

      if (isAdmin && !seededCatalogRef.current) {
        seededCatalogRef.current = true;
        await Promise.all(
          JOBS_DATA.map((job) =>
            setDoc(doc(db, 'jobs', job.id), {
              title: clampStr(job.title, 140),
              companyId: clampStr(job.companyId, 64),
              companyName: clampStr(job.companyName, 140),
              monogram: clampStr(job.monogram, 4),
              monogramVariant: job.monogramVariant,
              category: clampStr(job.category, 80),
              city: clampStr(job.city, 80),
              employmentType: job.employmentType,
              summary: clampStr(job.summary, 2000),
              responsibilities: job.responsibilities.slice(0, 10).map((r) => clampStr(r, 300)),
              requirements: job.requirements.slice(0, 10).map((r) => clampStr(r, 300)),
              imageUrl: clampStr(job.imageUrl, 500),
              imageAlt: clampStr(job.imageAlt, 240),
              searchKeywords: clampStr(job.searchKeywords, 300),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            })
          )
        );
        await setDoc(doc(db, 'meta', 'catalog'), {
          seeded: true,
          updatedAt: serverTimestamp(),
        });
        setJobs(JOBS_DATA);
        return;
      }

      setJobs(JOBS_DATA);
    } catch (error) {
      setJobs((prev) => (prev.length > 0 ? prev : JOBS_DATA));
      if (isTransientNetworkError(error)) {
        jobsLoadFailedRef.current = true;
      } else {
        try {
          handleFirestoreError(error, OperationType.LIST, 'jobs');
        } catch {
          // Already logged inside handleFirestoreError; keep UI usable
        }
      }
    } finally {
      setLoadingJobs(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!authReady) return;
    void loadJobsFromFirestore();
  }, [authReady, loadJobsFromFirestore]);

  const loadAdminApplications = useCallback(async () => {
    if (!isAdmin) {
      setApplications([]);
      setApplicationsError(null);
      return;
    }
    setLoadingApplications(true);
    setApplicationsError(null);
    try {
      const appsQuery = query(collection(db, 'applications'), limit(200));
      const appsSnap = await withNetworkRetry(() => getDocs(appsQuery));
      const nextApps: JobApplication[] = [...appsSnap.docs]
        .sort((a, b) => {
          const ta = a.data().createdAt?.toMillis?.() ?? 0;
          const tb = b.data().createdAt?.toMillis?.() ?? 0;
          return tb - ta;
        })
        .map((docSnap) => {
          const d = docSnap.data();
          const createdDate =
            d.createdAt && typeof d.createdAt.toDate === 'function'
              ? (d.createdAt.toDate() as Date)
              : new Date();
          return {
            id: docSnap.id,
            ownerId: String(d.ownerId || 'public'),
            jobId: String(d.jobId || ''),
            jobTitle: String(d.jobTitle || ''),
            companyName: String(d.companyName || ''),
            city: String(d.city || ''),
            fullName: String(d.fullName || ''),
            email: String(d.email || ''),
            phone: String(d.phone || ''),
            applicantLocation: String(d.applicantLocation || d.city || ''),
            whatsapp: String(d.whatsapp || d.phone || ''),
            cvFileName: String(d.cvFileName || ''),
            coverNote: String(d.coverNote || ''),
            status: (d.status as ApplicationStatus) || 'La helay',
            submittedLabel: formatDateLabel(createdDate),
          };
        });
      setApplications(nextApps);
      setApplicationsError(null);
    } catch (error) {
      if (isTransientNetworkError(error)) {
        setApplicationsError(
          'Xiriirka internetka ayaa go’ay intii Diwaanka la soo dejinayay. Fadlan hubi khadkaaga oo isku day mar kale.'
        );
      } else {
        setApplicationsError('Diwaanka codsiyada lama soo dejin karin hadda.');
        try {
          handleFirestoreError(error, OperationType.LIST, 'applications');
        } catch {
          // Already logged inside handleFirestoreError
        }
      }
    } finally {
      setLoadingApplications(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!authReady) return;
    void loadAdminApplications();
  }, [authReady, loadAdminApplications]);

  // Auto-retry failed background loads once connectivity returns
  useEffect(() => {
    if (!authReady || typeof window === 'undefined') return;
    const handleOnline = () => {
      if (jobsLoadFailedRef.current) {
        void loadJobsFromFirestore();
      }
      if (isAdmin && applicationsError) {
        void loadAdminApplications();
      }
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [authReady, isAdmin, applicationsError, loadJobsFromFirestore, loadAdminApplications]);

  // Sync saved jobs for signed-in users
  useEffect(() => {
    if (!authReady) return;
    if (!uid || !isVerifiedSignedIn) {
      setSavedJobs(readLocalStorage<SavedJob[]>(LOCAL_SAVED_KEY, DEFAULT_LOCAL_SAVED));
      return;
    }

    let cancelled = false;
    const savedQuery = query(
      collection(db, 'savedJobs'),
      where('ownerId', '==', uid),
      limit(50)
    );
    void withNetworkRetry(() => getDocs(savedQuery))
      .then((savedSnap) => {
        if (cancelled) return;
        const nextSaved: SavedJob[] = savedSnap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: String(d.ownerId),
            jobId: String(d.jobId),
            jobTitle: String(d.jobTitle),
            companyName: String(d.companyName),
            city: String(d.city),
          };
        });
        setSavedJobs(nextSaved);
      })
      .catch((error) => {
        if (cancelled || isTransientNetworkError(error)) return;
        try {
          handleFirestoreError(error, OperationType.LIST, 'savedJobs');
        } catch {
          // Already logged inside handleFirestoreError
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, uid, isVerifiedSignedIn]);

  const savedJobIdSet = useMemo(
    () => new Set(savedJobs.map((s) => s.jobId)),
    [savedJobs]
  );

  const appliedJobIdSet = useMemo(
    () => new Set(appliedJobIds),
    [appliedJobIds]
  );

  const toggleSaveJob = useCallback(
    async (job: JobListing) => {
      const isSaved = savedJobIdSet.has(job.id);
      if (uid && isVerifiedSignedIn) {
        const docId = `${uid}_${job.id}`.slice(0, 128);
        const docRef = doc(db, 'savedJobs', docId);
        if (isSaved) {
          try {
            await deleteDoc(docRef);
            setSavedJobs((prev) => prev.filter((item) => item.jobId !== job.id));
          } catch (error) {
            handleFirestoreError(error, OperationType.DELETE, `savedJobs/${docId}`);
          }
        } else {
          const savedItem: SavedJob = {
            id: docId,
            ownerId: uid,
            jobId: clampStr(job.id, 64),
            jobTitle: clampStr(job.title, 140),
            companyName: clampStr(job.companyName, 140),
            city: clampStr(job.city, 80),
          };
          try {
            await setDoc(docRef, {
              ownerId: savedItem.ownerId,
              jobId: savedItem.jobId,
              jobTitle: savedItem.jobTitle,
              companyName: savedItem.companyName,
              city: savedItem.city,
              createdAt: serverTimestamp(),
            });
            setSavedJobs((prev) => [
              savedItem,
              ...prev.filter((item) => item.jobId !== job.id),
            ]);
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, `savedJobs/${docId}`);
          }
        }
        return !isSaved;
      }

      setSavedJobs((prev) => {
        const next = isSaved
          ? prev.filter((item) => item.jobId !== job.id)
          : [
              {
                id: `local_${job.id}`,
                ownerId: 'local',
                jobId: job.id,
                jobTitle: job.title,
                companyName: job.companyName,
                city: job.city,
              },
              ...prev,
            ];
        writeLocalStorage(LOCAL_SAVED_KEY, next);
        return next;
      });
      return !isSaved;
    },
    [savedJobIdSet, uid, isVerifiedSignedIn]
  );

  const submitApplication = useCallback(
    async (input: SubmitApplicationInput) => {
      const cleanName = clampStr(input.fullName, 120);
      const cleanEmail = clampStr(input.email || '', 160);
      const cleanPhone = clampStr(input.phone, 32);
      const cleanLocation = clampStr(input.applicantLocation, 100);
      const cleanWhatsapp = clampStr(input.whatsapp, 32);
      const cleanCv = clampStr(input.cvFileName || '', 160);
      const cleanNote = clampStr(input.coverNote || '', 1500);

      const newAppRef = doc(collection(db, 'applications'));
      const ownerId = uid && isVerifiedSignedIn ? uid : 'public';

      const nextApp: JobApplication = {
        id: newAppRef.id,
        ownerId,
        jobId: clampStr(input.job.id, 64),
        jobTitle: clampStr(input.job.title, 140),
        companyName: clampStr(input.job.companyName, 140),
        city: clampStr(input.job.city, 80),
        fullName: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        applicantLocation: cleanLocation,
        whatsapp: cleanWhatsapp,
        cvFileName: cleanCv,
        coverNote: cleanNote,
        status: 'La helay',
        submittedLabel: formatDateLabel(new Date()),
      };

      try {
        await setDoc(newAppRef, {
          ownerId: nextApp.ownerId,
          jobId: nextApp.jobId,
          jobTitle: nextApp.jobTitle,
          companyName: nextApp.companyName,
          city: nextApp.city,
          fullName: nextApp.fullName,
          ...(nextApp.email ? { email: nextApp.email } : {}),
          phone: nextApp.phone,
          applicantLocation: nextApp.applicantLocation,
          whatsapp: nextApp.whatsapp,
          cvFileName: nextApp.cvFileName,
          coverNote: nextApp.coverNote,
          status: nextApp.status,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.CREATE,
          `applications/${newAppRef.id}`
        );
        throw error;
      }

      setAppliedJobIds((prev) => {
        if (prev.includes(nextApp.jobId)) return prev;
        const next = [nextApp.jobId, ...prev];
        writeLocalStorage(LOCAL_APPLIED_IDS_KEY, next);
        return next;
      });

      if (isAdmin) {
        setApplications((prev) => [nextApp, ...prev]);
      }

      // Best-effort server-side Telegram alert (awaited with 8s timeout; avoid keepalive issues in mobile iframes)
      const abortController = new AbortController();
      const timeoutId = window.setTimeout(() => abortController.abort(), 8000);
      try {
        await fetch('/api/telegram/notify-application', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: abortController.signal,
          body: JSON.stringify({
            jobTitle: nextApp.jobTitle,
            companyName: nextApp.companyName,
            fullName: nextApp.fullName,
            applicantLocation: nextApp.applicantLocation,
            phone: nextApp.phone,
            whatsapp: nextApp.whatsapp,
            ...(nextApp.email ? { email: nextApp.email } : {}),
            coverNote: nextApp.coverNote,
          }),
        });
      } catch {
        // Never block or fail the saved application if Telegram is unreachable
      } finally {
        window.clearTimeout(timeoutId);
      }
    },
    [uid, isVerifiedSignedIn, isAdmin]
  );

  const saveJob = useCallback(
    async (
      input: JobFormInput,
      editingJobId?: string,
      uploadedMedia?: CompressedJobImage | null
    ): Promise<JobListing> => {
      if (!isAdmin || !uid) {
        throw new Error('Kaliya maamulka ayaa wax ka beddeli kara shaqooyinka.');
      }

      const jobId =
        editingJobId ||
        `job-${slugifyId(input.title, 'shaqo')}-${Date.now().toString(36)}`.slice(0, 64);

      let finalImageUrl = input.imageUrl.trim();
      if (uploadedMedia) {
        try {
          await setDoc(doc(db, 'jobMedia', jobId), {
            jobId,
            mimeType: uploadedMedia.mimeType,
            base64Data: uploadedMedia.base64Data,
            updatedBy: uid,
            updatedAt: serverTimestamp(),
          });
          primeJobMediaCache(jobId, uploadedMedia.previewUrl);
          finalImageUrl = `media:${jobId}`;
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `jobMedia/${jobId}`);
          throw error;
        }
      } else if (!isSafeJobImageUrl(finalImageUrl)) {
        finalImageUrl = BUILT_IN_JOB_PHOTOS[0].url;
      }

      const companyName = clampStr(input.companyName, 140);
      const title = clampStr(input.title, 140);
      const city = clampStr(input.city, 80);
      const cleanResponsibilities = input.responsibilities
        .map((r) => clampStr(r, 300))
        .filter(Boolean)
        .slice(0, 10);
      const cleanRequirements = input.requirements
        .map((r) => clampStr(r, 300))
        .filter(Boolean)
        .slice(0, 10);

      const responsibilities =
        cleanResponsibilities.length > 0
          ? cleanResponsibilities
          : ['Fulinta hawlaha shaqada si waafaqsan habraaca shirkadda.'];
      const requirements =
        cleanRequirements.length > 0
          ? cleanRequirements
          : ['Khibrad la xiriirta booskan iyo xirfad wada-shaqeyn wanaagsan.'];

      const companyId = slugifyId(companyName, 'company');
      const monogram = makeMonogram(companyName);
      const category = clampStr(input.category, 80);
      const monogramVariant: 'solid' | 'soft' =
        category === 'Maaliyadda' || category === 'Saadka'
          ? 'soft'
          : 'solid';
      const searchKeywords = clampStr(
        `${title} ${companyName} ${city} ${category} ${input.employmentType}`.toLowerCase(),
        300
      );

      const payload = {
        title,
        companyId,
        companyName,
        monogram,
        monogramVariant,
        category,
        city,
        employmentType: input.employmentType,
        summary: clampStr(input.summary, 2000),
        responsibilities,
        requirements,
        imageUrl: clampStr(finalImageUrl, 500),
        imageAlt: clampStr(input.imageAlt || `${title} — ${companyName}`, 240),
        searchKeywords,
      };

      const jobRef = doc(db, 'jobs', jobId);
      if (editingJobId) {
        try {
          await updateDoc(jobRef, {
            ...payload,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `jobs/${jobId}`);
          throw error;
        }
      } else {
        try {
          await setDoc(jobRef, {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await setDoc(doc(db, 'meta', 'catalog'), {
            seeded: true,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `jobs/${jobId}`);
          throw error;
        }
      }

      const savedListing: JobListing = {
        id: jobId,
        ...payload,
      };

      setJobs((prev) => {
        if (editingJobId) {
          return prev.map((item) => (item.id === jobId ? savedListing : item));
        }
        return [savedListing, ...prev];
      });

      return savedListing;
    },
    [isAdmin, uid]
  );

  const deleteJob = useCallback(
    async (job: JobListing) => {
      if (!isAdmin) {
        throw new Error('Kaliya maamulka ayaa tirtiri kara shaqooyinka.');
      }
      try {
        await setDoc(doc(db, 'meta', 'catalog'), {
          seeded: true,
          updatedAt: serverTimestamp(),
        });
        await deleteDoc(doc(db, 'jobs', job.id));
        if (job.imageUrl.startsWith('media:')) {
          const mediaId = job.imageUrl.slice('media:'.length);
          if (mediaId) {
            await deleteDoc(doc(db, 'jobMedia', mediaId)).catch(() => undefined);
          }
        }
        setJobs((prev) => prev.filter((item) => item.id !== job.id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `jobs/${job.id}`);
        throw error;
      }
    },
    [isAdmin]
  );

  const updateApplicationStatus = useCallback(
    async (applicationId: string, nextStatus: ApplicationStatus) => {
      if (!isAdmin) return;
      try {
        await updateDoc(doc(db, 'applications', applicationId), {
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
        setApplications((prev) =>
          prev.map((app) =>
            app.id === applicationId ? { ...app, status: nextStatus } : app
          )
        );
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.UPDATE,
          `applications/${applicationId}`
        );
        throw error;
      }
    },
    [isAdmin]
  );

  const deleteApplication = useCallback(
    async (applicationId: string) => {
      if (!isAdmin) return;
      try {
        await deleteDoc(doc(db, 'applications', applicationId));
        setApplications((prev) => prev.filter((app) => app.id !== applicationId));
      } catch (error) {
        handleFirestoreError(
          error,
          OperationType.DELETE,
          `applications/${applicationId}`
        );
        throw error;
      }
    },
    [isAdmin]
  );

  return {
    jobs,
    loadingJobs,
    applications,
    loadingApplications,
    applicationsError,
    savedJobs,
    savedJobIdSet,
    appliedJobIdSet,
    profile,
    isAdmin,
    isCloudSynced: Boolean(uid && isVerifiedSignedIn),
    toggleSaveJob,
    submitApplication,
    saveJob,
    deleteJob,
    updateApplicationStatus,
    deleteApplication,
    refreshAdminData: loadAdminApplications,
  };
}

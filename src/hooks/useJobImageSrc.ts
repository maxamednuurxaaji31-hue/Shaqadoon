import { useEffect, useState } from 'react';
import { doc, getDoc } from 'firebase/firestore/lite';
import { db } from '../firebase';
import { isSafeJobImageUrl } from '../utils/adminAndMedia';

const mediaBlobCache = new Map<string, string>();
const inflightMediaFetches = new Map<string, Promise<string>>();

export function primeJobMediaCache(jobId: string, blobUrl: string): void {
  mediaBlobCache.set(jobId, blobUrl);
}

async function fetchJobMediaBlobUrl(jobId: string): Promise<string> {
  const cached = mediaBlobCache.get(jobId);
  if (cached) return cached;

  const existingPromise = inflightMediaFetches.get(jobId);
  if (existingPromise) return existingPromise;

  const promise = (async () => {
    try {
      const snap = await getDoc(doc(db, 'jobMedia', jobId));
      if (!snap.exists()) return '';
      const data = snap.data();
      const mimeType = String(data.mimeType || '');
      const base64Data = String(data.base64Data || '');
      if (
        !['image/jpeg', 'image/png', 'image/webp'].includes(mimeType) ||
        !base64Data
      ) {
        return '';
      }
      const binary = atob(base64Data);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
      }
      const blob = new Blob([bytes], { type: mimeType });
      const blobUrl = URL.createObjectURL(blob);
      mediaBlobCache.set(jobId, blobUrl);
      return blobUrl;
    } catch {
      return '';
    } finally {
      inflightMediaFetches.delete(jobId);
    }
  })();

  inflightMediaFetches.set(jobId, promise);
  return promise;
}

export function useJobImageSrc(imageUrl: string): string {
  const [resolved, setResolved] = useState<string>(() => {
    if (!isSafeJobImageUrl(imageUrl)) return '';
    if (imageUrl.startsWith('media:')) {
      const jobId = imageUrl.slice('media:'.length);
      return mediaBlobCache.get(jobId) || '';
    }
    return imageUrl;
  });

  useEffect(() => {
    if (!isSafeJobImageUrl(imageUrl)) {
      setResolved('');
      return;
    }
    if (!imageUrl.startsWith('media:')) {
      setResolved(imageUrl);
      return;
    }
    const jobId = imageUrl.slice('media:'.length);
    const cached = mediaBlobCache.get(jobId);
    if (cached) {
      setResolved(cached);
      return;
    }
    let cancelled = false;
    void fetchJobMediaBlobUrl(jobId).then((url) => {
      if (!cancelled) {
        setResolved(url);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [imageUrl]);

  return resolved;
}

import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_PROGRAMS,
  DEFAULT_PUBLICATIONS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_WORKS,
} from '../data/defaultShowcase';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import type {
  AdminRole,
  AdminUserItem,
  ContentStatus,
  InquiryItem,
  InquiryStatus,
  ProgramItem,
  PublicationItem,
  SiteSettings,
  WorkItem,
} from '../types/kawantra';

export function slugifyTitle(input: string): string {
  const cleaned = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned.length >= 3 ? cleaned.slice(0, 180) : `publikasi-${Date.now()}`;
}

function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export async function uploadAdminImage(file: File): Promise<string> {
  const allowed = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Format file harus PNG, JPG/JPEG, atau WebP.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Ukuran file maksimal 5 MB.');
  }
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('Silakan masuk sebagai admin terlebih dahulu.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  const token = await currentUser.getIdToken();
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ dataUrl }),
  });

  const data = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !data.url) {
    throw new Error(data.error || 'Gagal mengunggah gambar ke server.');
  }
  return data.url;
}

function sortByCreatedAtDesc<T extends { createdAt?: unknown }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const getMs = (val: unknown): number => {
      if (!val || typeof val !== 'object') return 0;
      const maybeTs = val as { toMillis?: () => number; seconds?: number };
      if (typeof maybeTs.toMillis === 'function') return maybeTs.toMillis();
      if (typeof maybeTs.seconds === 'number') return maybeTs.seconds * 1000;
      return 0;
    };
    return getMs(b.createdAt) - getMs(a.createdAt);
  });
}

// --- Public Listeners ---
export function subscribePublishedPublications(
  onData: (items: PublicationItem[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'publications';
  const q = query(collection(db, path), where('status', '==', 'published'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: PublicationItem[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PublicationItem, 'id'>),
      }));
      onData(sortByCreatedAtDesc(list));
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublishedPrograms(
  onData: (items: ProgramItem[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'programs';
  const q = query(collection(db, path), where('status', '==', 'published'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: ProgramItem[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ProgramItem, 'id'>),
      }));
      onData(sortByCreatedAtDesc(list));
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribePublishedWorks(
  onData: (items: WorkItem[]) => void,
  onError?: (err: Error) => void
) {
  const path = 'works';
  const q = query(collection(db, path), where('status', '==', 'published'));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: WorkItem[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<WorkItem, 'id'>),
      }));
      onData(sortByCreatedAtDesc(list));
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeSiteSettings(
  onData: (settings: SiteSettings) => void,
  onError?: (err: Error) => void
) {
  const path = 'siteSettings/main';
  return onSnapshot(
    doc(db, 'siteSettings', 'main'),
    (snap) => {
      if (snap.exists()) {
        onData({
          ...DEFAULT_SITE_SETTINGS,
          ...(snap.data() as Partial<SiteSettings>),
        });
      } else {
        onData(DEFAULT_SITE_SETTINGS);
      }
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

// --- Admin Listeners ---
export function subscribeAllPublications(
  onData: (items: PublicationItem[]) => void
) {
  const path = 'publications';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PublicationItem, 'id'>),
        }))
      );
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeAllPrograms(onData: (items: ProgramItem[]) => void) {
  const path = 'programs';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ProgramItem, 'id'>),
        }))
      );
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeAllWorks(onData: (items: WorkItem[]) => void) {
  const path = 'works';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<WorkItem, 'id'>),
        }))
      );
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeAllInquiries(onData: (items: InquiryItem[]) => void) {
  const path = 'inquiries';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<InquiryItem, 'id'>),
        }))
      );
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export function subscribeAdmins(onData: (items: AdminUserItem[]) => void) {
  const path = 'admins';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      onData(
        snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AdminUserItem, 'id'>),
        }))
      );
    },
    (error) => handleFirestoreError(error, OperationType.LIST, path)
  );
}

export async function checkIsRegisteredAdmin(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

// --- Public Inquiry Submission ---
export async function submitPublicInquiry(input: {
  senderName: string;
  senderEmail: string;
  topic: string;
  message: string;
}): Promise<void> {
  const senderName = clampString(input.senderName, 120);
  const senderEmail = clampString(input.senderEmail, 160);
  const topic = clampString(input.topic, 80);
  const message = clampString(input.message, 2000);

  if (senderName.length < 2) throw new Error('Nama lengkap minimal 2 karakter.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
    throw new Error('Format alamat email tidak valid.');
  }
  if (topic.length < 2) throw new Error('Silakan pilih topik pesan.');
  if (message.length < 10) throw new Error('Pesan minimal 10 karakter.');

  const path = 'inquiries';
  try {
    await addDoc(collection(db, path), {
      senderName,
      senderEmail,
      topic,
      message,
      status: 'new' as InquiryStatus,
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// --- Admin CRUD: Publications ---
export async function createPublication(
  authorId: string,
  input: Omit<PublicationItem, 'id' | 'authorId' | 'createdAt' | 'updatedAt' | 'isFallback'>
): Promise<void> {
  const path = 'publications';
  const title = clampString(input.title, 180);
  const slug = slugifyTitle(input.slug || title);
  const category = clampString(input.category, 60);
  const excerpt = clampString(input.excerpt, 400);
  const body = clampString(input.body, 12000);
  const coverImage = clampString(input.coverImage, 500);
  const authorName = clampString(input.authorName, 100);
  const publishedDateLabel = clampString(input.publishedDateLabel, 60);
  const readTimeMinutes = Math.min(120, Math.max(1, Number(input.readTimeMinutes) || 4));

  if (title.length < 3) throw new Error('Judul publikasi minimal 3 karakter.');
  if (excerpt.length < 10) throw new Error('Ringkasan minimal 10 karakter.');
  if (body.length < 20) throw new Error('Isi artikel minimal 20 karakter.');
  if (authorName.length < 2) throw new Error('Nama penulis minimal 2 karakter.');

  try {
    await addDoc(collection(db, path), {
      title,
      slug,
      category,
      excerpt,
      body,
      coverImage,
      authorName,
      authorId,
      readTimeMinutes,
      featured: Boolean(input.featured),
      status: input.status,
      publishedDateLabel,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePublication(
  id: string,
  input: Omit<PublicationItem, 'id' | 'authorId' | 'createdAt' | 'updatedAt' | 'isFallback'>
): Promise<void> {
  const path = `publications/${id}`;
  const title = clampString(input.title, 180);
  const slug = slugifyTitle(input.slug || title);
  const category = clampString(input.category, 60);
  const excerpt = clampString(input.excerpt, 400);
  const body = clampString(input.body, 12000);
  const coverImage = clampString(input.coverImage, 500);
  const authorName = clampString(input.authorName, 100);
  const publishedDateLabel = clampString(input.publishedDateLabel, 60);
  const readTimeMinutes = Math.min(120, Math.max(1, Number(input.readTimeMinutes) || 4));

  if (title.length < 3) throw new Error('Judul publikasi minimal 3 karakter.');
  if (excerpt.length < 10) throw new Error('Ringkasan minimal 10 karakter.');
  if (body.length < 20) throw new Error('Isi artikel minimal 20 karakter.');

  try {
    await updateDoc(doc(db, 'publications', id), {
      title,
      slug,
      category,
      excerpt,
      body,
      coverImage,
      authorName,
      readTimeMinutes,
      featured: Boolean(input.featured),
      status: input.status,
      publishedDateLabel,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePublication(id: string): Promise<void> {
  const path = `publications/${id}`;
  try {
    await deleteDoc(doc(db, 'publications', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin CRUD: Programs ---
export async function createProgram(
  authorId: string,
  input: Omit<ProgramItem, 'id' | 'authorId' | 'createdAt' | 'updatedAt' | 'isFallback'>
): Promise<void> {
  const path = 'programs';
  const title = clampString(input.title, 160);
  const programType = clampString(input.programType, 60);
  const scheduleLabel = clampString(input.scheduleLabel, 100);
  const location = clampString(input.location, 140);
  const summary = clampString(input.summary, 600);
  const coverImage = clampString(input.coverImage, 500);
  const capacityLabel = clampString(input.capacityLabel, 80);

  if (title.length < 3) throw new Error('Judul program minimal 3 karakter.');
  if (summary.length < 10) throw new Error('Ringkasan program minimal 10 karakter.');

  try {
    await addDoc(collection(db, path), {
      title,
      programType,
      scheduleLabel,
      location,
      summary,
      coverImage,
      capacityLabel,
      registrationOpen: Boolean(input.registrationOpen),
      status: input.status,
      authorId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProgram(
  id: string,
  input: Omit<ProgramItem, 'id' | 'authorId' | 'createdAt' | 'updatedAt' | 'isFallback'>
): Promise<void> {
  const path = `programs/${id}`;
  try {
    await updateDoc(doc(db, 'programs', id), {
      title: clampString(input.title, 160),
      programType: clampString(input.programType, 60),
      scheduleLabel: clampString(input.scheduleLabel, 100),
      location: clampString(input.location, 140),
      summary: clampString(input.summary, 600),
      coverImage: clampString(input.coverImage, 500),
      capacityLabel: clampString(input.capacityLabel, 80),
      registrationOpen: Boolean(input.registrationOpen),
      status: input.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProgram(id: string): Promise<void> {
  const path = `programs/${id}`;
  try {
    await deleteDoc(doc(db, 'programs', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin CRUD: Works ---
export async function createWork(
  authorId: string,
  input: Omit<WorkItem, 'id' | 'authorId' | 'createdAt' | 'updatedAt' | 'isFallback'>
): Promise<void> {
  const path = 'works';
  const title = clampString(input.title, 160);
  const description = clampString(input.description, 1200);
  if (title.length < 2) throw new Error('Judul karya minimal 2 karakter.');
  if (description.length < 10) throw new Error('Deskripsi karya minimal 10 karakter.');

  try {
    await addDoc(collection(db, path), {
      title,
      creatorName: clampString(input.creatorName, 120),
      medium: clampString(input.medium, 120),
      year: clampString(input.year, 12),
      accessionCode: clampString(input.accessionCode, 40),
      description,
      coverImage: clampString(input.coverImage, 500),
      status: input.status,
      authorId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWork(
  id: string,
  input: Omit<WorkItem, 'id' | 'authorId' | 'createdAt' | 'updatedAt' | 'isFallback'>
): Promise<void> {
  const path = `works/${id}`;
  try {
    await updateDoc(doc(db, 'works', id), {
      title: clampString(input.title, 160),
      creatorName: clampString(input.creatorName, 120),
      medium: clampString(input.medium, 120),
      year: clampString(input.year, 12),
      accessionCode: clampString(input.accessionCode, 40),
      description: clampString(input.description, 1200),
      coverImage: clampString(input.coverImage, 500),
      status: input.status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWork(id: string): Promise<void> {
  const path = `works/${id}`;
  try {
    await deleteDoc(doc(db, 'works', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin Site Settings ---
export async function saveSiteSettings(
  userId: string,
  settings: SiteSettings
): Promise<void> {
  const path = 'siteSettings/main';
  const payload = {
    brandTitle: clampString(settings.brandTitle, 80),
    brandSubtitle: clampString(settings.brandSubtitle, 120),
    logoUrl: clampString(settings.logoUrl || DEFAULT_SITE_SETTINGS.logoUrl || '', 500),
    heroEyebrow: clampString(settings.heroEyebrow, 120),
    heroHeadline: clampString(settings.heroHeadline, 200),
    heroDescription: clampString(settings.heroDescription, 600),
    manifestoTitle: clampString(settings.manifestoTitle, 160),
    manifestoBody: clampString(settings.manifestoBody, 2000),
    galleryHours: clampString(settings.galleryHours, 120),
    galleryLocation: clampString(settings.galleryLocation, 160),
    contactEmail: clampString(settings.contactEmail, 120),
    updatedBy: userId,
    updatedAt: serverTimestamp(),
  };

  if (!payload.logoUrl) throw new Error('URL atau file logo tidak boleh kosong.');
  if (payload.heroHeadline.length < 5) throw new Error('Headline hero minimal 5 karakter.');
  if (payload.manifestoBody.length < 20) throw new Error('Teks manifesto minimal 20 karakter.');

  try {
    await setDoc(doc(db, 'siteSettings', 'main'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Admin Inquiry Triage ---
export async function updateInquiryTriage(
  id: string,
  status: InquiryStatus,
  adminNote: string
): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await updateDoc(doc(db, 'inquiries', id), {
      status,
      adminNote: clampString(adminNote, 500),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiry(id: string): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin Team Management ---
export async function addAdminMember(
  addedByUid: string,
  input: { uid: string; email: string; name: string; role: AdminRole }
): Promise<void> {
  const uid = clampString(input.uid, 128);
  if (!/^[a-zA-Z0-9_-]+$/.test(uid)) {
    throw new Error('UID pengguna hanya boleh huruf, angka, garis bawah, atau tanda hubung.');
  }
  const path = `admins/${uid}`;
  try {
    await setDoc(doc(db, 'admins', uid), {
      email: clampString(input.email, 160),
      name: clampString(input.name, 120),
      role: input.role,
      addedBy: addedByUid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function removeAdminMember(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Seed Starter Showcase into Firestore (Admin only) ---
export async function seedInitialShowcaseData(userId: string): Promise<void> {
  const batch = writeBatch(db);

  DEFAULT_PUBLICATIONS.forEach((pub) => {
    const ref = doc(db, 'publications', pub.id);
    batch.set(ref, {
      title: pub.title,
      slug: pub.slug,
      category: pub.category,
      excerpt: pub.excerpt,
      body: pub.body,
      coverImage: pub.coverImage,
      authorName: pub.authorName,
      authorId: userId,
      readTimeMinutes: pub.readTimeMinutes,
      featured: pub.featured,
      status: 'published' as ContentStatus,
      publishedDateLabel: pub.publishedDateLabel,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  DEFAULT_PROGRAMS.forEach((prog) => {
    const ref = doc(db, 'programs', prog.id);
    batch.set(ref, {
      title: prog.title,
      programType: prog.programType,
      scheduleLabel: prog.scheduleLabel,
      location: prog.location,
      summary: prog.summary,
      coverImage: prog.coverImage,
      capacityLabel: prog.capacityLabel,
      registrationOpen: prog.registrationOpen,
      status: 'published' as ContentStatus,
      authorId: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  DEFAULT_WORKS.forEach((work) => {
    const ref = doc(db, 'works', work.id);
    batch.set(ref, {
      title: work.title,
      creatorName: work.creatorName,
      medium: work.medium,
      year: work.year,
      accessionCode: work.accessionCode,
      description: work.description,
      coverImage: work.coverImage,
      status: 'published' as ContentStatus,
      authorId: userId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  batch.set(doc(db, 'siteSettings', 'main'), {
    ...DEFAULT_SITE_SETTINGS,
    updatedBy: userId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'batch-seed');
  }
}

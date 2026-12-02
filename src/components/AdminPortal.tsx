import React, { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { signInWithPopup, signOut } from 'firebase/auth';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  Edit3,
  ExternalLink,
  Inbox,
  Layers,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  HERO_PAVILION_IMAGE,
  JOURNAL_INDIGO_IMAGE,
  KAWANTRA_LOGO_IMAGE,
} from '../data/defaultShowcase';
import { MediaInputField } from './MediaInputField';
import {
  auth,
  googleProvider,
  PRIMARY_ADMIN_EMAIL,
} from '../lib/firebase';
import {
  addAdminMember,
  checkIsRegisteredAdmin,
  createProgram,
  createPublication,
  createWork,
  deleteInquiry,
  deleteProgram,
  deletePublication,
  deleteWork,
  removeAdminMember,
  saveSiteSettings,
  seedInitialShowcaseData,
  slugifyTitle,
  subscribeAdmins,
  subscribeAllInquiries,
  subscribeAllPrograms,
  subscribeAllPublications,
  subscribeAllWorks,
  updateInquiryTriage,
  updateProgram,
  updatePublication,
  updateWork,
} from '../lib/kawantraService';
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

type AdminTab =
  | 'overview'
  | 'publications'
  | 'programs'
  | 'works'
  | 'inquiries'
  | 'settings'
  | 'team';

interface AdminPortalProps {
  user: User | null;
  authLoading: boolean;
  siteSettings: SiteSettings;
  onBackToPublic: () => void;
}

const STATUS_LABELS: Record<ContentStatus, string> = {
  published: 'Terbit',
  draft: 'Draf',
  archived: 'Diarsipkan',
};

const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  new: 'Baru',
  reviewed: 'Ditinjau',
  resolved: 'Selesai',
};

export function AdminPortal({
  user,
  authLoading,
  siteSettings,
  onBackToPublic,
}: AdminPortalProps) {
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContentStatus>('all');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [seeding, setSeeding] = useState(false);

  // Admin Collections State
  const [publications, setPublications] = useState<PublicationItem[]>([]);
  const [programs, setPrograms] = useState<ProgramItem[]>([]);
  const [works, setWorks] = useState<WorkItem[]>([]);
  const [inquiries, setInquiries] = useState<InquiryItem[]>([]);
  const [admins, setAdmins] = useState<AdminUserItem[]>([]);

  // Modal Editors
  const [editingPub, setEditingPub] = useState<Partial<PublicationItem> | null>(null);
  const [editingProg, setEditingProg] = useState<Partial<ProgramItem> | null>(null);
  const [editingWork, setEditingWork] = useState<Partial<WorkItem> | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    type: 'pub' | 'prog' | 'work' | 'inquiry';
    id: string;
    label: string;
  } | null>(null);
  const [savingForm, setSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Settings Editor State
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  // Inquiry Triage State
  const [triagingInquiry, setTriagingInquiry] = useState<InquiryItem | null>(null);
  const [triageStatus, setTriageStatus] = useState<InquiryStatus>('reviewed');
  const [triageNote, setTriageNote] = useState('');

  // Team Add State
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminRole, setNewAdminRole] = useState<AdminRole>('editor');

  useEffect(() => {
    setSettingsDraft(siteSettings);
  }, [siteSettings]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 3500);
  };

  // Verify admin authorization
  useEffect(() => {
    let active = true;
    async function verify() {
      if (authLoading) return;
      if (!user) {
        if (active) {
          setIsAuthorized(false);
          setCheckingRole(false);
        }
        return;
      }

      if (!user.emailVerified) {
        if (active) {
          setIsAuthorized(false);
          setCheckingRole(false);
        }
        return;
      }

      if (user.email === PRIMARY_ADMIN_EMAIL) {
        if (active) {
          setIsAuthorized(true);
          setCheckingRole(false);
        }
        return;
      }

      try {
        const registered = await checkIsRegisteredAdmin(user.uid);
        if (active) {
          setIsAuthorized(registered);
          setCheckingRole(false);
        }
      } catch {
        if (active) {
          setIsAuthorized(false);
          setCheckingRole(false);
        }
      }
    }
    void verify();
    return () => {
      active = false;
    };
  }, [user, authLoading]);

  // Attach Firestore listeners only when authorized
  useEffect(() => {
    if (!user || !isAuthorized) return;
    const isPrimary = user.email === PRIMARY_ADMIN_EMAIL;

    const unsubs: Array<() => void> = [];
    if (isPrimary) {
      unsubs.push(subscribeAllPublications(setPublications));
      unsubs.push(subscribeAllPrograms(setPrograms));
      unsubs.push(subscribeAllWorks(setWorks));
      unsubs.push(subscribeAllInquiries(setInquiries));
      unsubs.push(subscribeAdmins(setAdmins));
    } else {
      import('../lib/kawantraService').then((svc) => {
        unsubs.push(svc.subscribePublishedPublications(setPublications));
        unsubs.push(svc.subscribePublishedPrograms(setPrograms));
        unsubs.push(svc.subscribePublishedWorks(setWorks));
      });
    }
    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [user, isAuthorized]);

  const handleGoogleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan Google. Pastikan popup tidak diblokir.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSeedInitial = async () => {
    if (!user) return;
    setSeeding(true);
    try {
      await seedInitialShowcaseData(user.uid);
      showToast('Data awal publikasi, program, karya, dan pengaturan berhasil diisi ke Firestore.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal mengisi data awal.');
    } finally {
      setSeeding(false);
    }
  };

  const filteredPublications = useMemo(() => {
    return publications.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const q = searchQuery.toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.authorName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [publications, statusFilter, searchQuery]);

  const filteredPrograms = useMemo(() => {
    return programs.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const q = searchQuery.toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.programType.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [programs, statusFilter, searchQuery]);

  const filteredWorks = useMemo(() => {
    return works.filter((item) => {
      const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
      const q = searchQuery.toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.creatorName.toLowerCase().includes(q) ||
        item.accessionCode.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [works, statusFilter, searchQuery]);

  const unreadInquiriesCount = useMemo(
    () => inquiries.filter((i) => i.status === 'new').length,
    [inquiries]
  );

  // --- Save Handlers ---
  const handleSavePublication = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !editingPub) return;
    setFormError(null);
    setSavingForm(true);
    try {
      const payload = {
        title: editingPub.title || '',
        slug: editingPub.slug || slugifyTitle(editingPub.title || ''),
        category: editingPub.category || 'Esai Kuratorial',
        excerpt: editingPub.excerpt || '',
        body: editingPub.body || '',
        coverImage: editingPub.coverImage ?? JOURNAL_INDIGO_IMAGE,
        authorName: editingPub.authorName || user.displayName || 'Redaksi KAWANTRA',
        readTimeMinutes: Number(editingPub.readTimeMinutes) || 5,
        featured: Boolean(editingPub.featured),
        status: (editingPub.status || 'published') as ContentStatus,
        publishedDateLabel: editingPub.publishedDateLabel || 'Desember 2026',
      };
      if (editingPub.id) {
        await updatePublication(editingPub.id, payload);
        showToast('Publikasi berhasil diperbarui.');
      } else {
        await createPublication(user.uid, payload);
        showToast('Publikasi baru berhasil disimpan.');
      }
      setEditingPub(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan publikasi.');
    } finally {
      setSavingForm(false);
    }
  };

  const handleSaveProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !editingProg) return;
    setFormError(null);
    setSavingForm(true);
    try {
      const payload = {
        title: editingProg.title || '',
        programType: editingProg.programType || 'Pameran',
        scheduleLabel: editingProg.scheduleLabel || '',
        location: editingProg.location || 'Paviliun KAWANTRA',
        summary: editingProg.summary || '',
        coverImage: editingProg.coverImage ?? HERO_PAVILION_IMAGE,
        capacityLabel: editingProg.capacityLabel || 'Terbuka untuk Umum',
        registrationOpen: Boolean(editingProg.registrationOpen ?? true),
        status: (editingProg.status || 'published') as ContentStatus,
      };
      if (editingProg.id) {
        await updateProgram(editingProg.id, payload);
        showToast('Program berhasil diperbarui.');
      } else {
        await createProgram(user.uid, payload);
        showToast('Program baru berhasil ditambahkan.');
      }
      setEditingProg(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan program.');
    } finally {
      setSavingForm(false);
    }
  };

  const handleSaveWork = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !editingWork) return;
    setFormError(null);
    setSavingForm(true);
    try {
      const payload = {
        title: editingWork.title || '',
        creatorName: editingWork.creatorName || '',
        medium: editingWork.medium || '',
        year: editingWork.year || '2026',
        accessionCode: editingWork.accessionCode || 'ACC. 2026.01',
        description: editingWork.description || '',
        coverImage: editingWork.coverImage ?? JOURNAL_INDIGO_IMAGE,
        status: (editingWork.status || 'published') as ContentStatus,
      };
      if (editingWork.id) {
        await updateWork(editingWork.id, payload);
        showToast('Arsip karya berhasil diperbarui.');
      } else {
        await createWork(user.uid, payload);
        showToast('Karya baru berhasil ditambahkan ke arsip.');
      }
      setEditingWork(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan arsip karya.');
    } finally {
      setSavingForm(false);
    }
  };

  const handleExecuteDelete = async () => {
    if (!confirmDelete) return;
    try {
      if (confirmDelete.type === 'pub') await deletePublication(confirmDelete.id);
      if (confirmDelete.type === 'prog') await deleteProgram(confirmDelete.id);
      if (confirmDelete.type === 'work') await deleteWork(confirmDelete.id);
      if (confirmDelete.type === 'inquiry') await deleteInquiry(confirmDelete.id);
      showToast(`"${confirmDelete.label}" telah dihapus.`);
      setConfirmDelete(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menghapus data.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingSettings(true);
    setFormError(null);
    try {
      await saveSiteSettings(user.uid, settingsDraft);
      showToast('Pengaturan web publik berhasil disimpan dan langsung tayang.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleSaveTriage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!triagingInquiry) return;
    setSavingForm(true);
    try {
      await updateInquiryTriage(triagingInquiry.id, triageStatus, triageNote);
      showToast('Status pesan berhasil diperbarui.');
      setTriagingInquiry(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memperbarui pesan.');
    } finally {
      setSavingForm(false);
    }
  };

  const handleAddAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);
    setSavingForm(true);
    try {
      await addAdminMember(user.uid, {
        uid: newAdminUid,
        email: newAdminEmail,
        name: newAdminName,
        role: newAdminRole,
      });
      setNewAdminUid('');
      setNewAdminEmail('');
      setNewAdminName('');
      showToast('Anggota tim admin berhasil ditambahkan.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal menambahkan admin.');
    } finally {
      setSavingForm(false);
    }
  };

  // --- Gate: Loading / Sign-In / Access Denied ---
  if (authLoading || checkingRole) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <img
            src={KAWANTRA_LOGO_IMAGE}
            alt="KAWANTRA"
            referrerPolicy="no-referrer"
            className="w-16 h-16 object-contain mx-auto animate-pulse"
          />
          <p className="text-sm text-[#5C5852]">Memeriksa sesi pengelola KAWANTRA...</p>
        </div>
      </div>
    );
  }

  const activeLogo = siteSettings.logoUrl || KAWANTRA_LOGO_IMAGE;

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FDFCF9] border border-stone-200 rounded-xl p-8 space-y-6">
          <div className="flex items-center gap-4">
            <img
              src={activeLogo}
              alt="KAWANTRA — The Collective Aura"
              referrerPolicy="no-referrer"
              className="w-16 h-16 object-contain"
            />
            <div>
              <h1 className="font-serif text-2xl font-bold text-[#114CB6]">KAWANTRA</h1>
              <p className="text-xs font-mono uppercase tracking-widest text-[#5C5852]">
                Portal Pengelola (Admin)
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="font-serif text-2xl font-semibold text-[#171614]">
              Masuk untuk Mengelola Konten
            </h2>
            <p className="text-sm text-[#5C5852] leading-relaxed">
              Kelola terbitan jurnal, agenda program, arsip karya kolektif, pengaturan web publik, serta pesan kolaborasi yang masuk.
            </p>
          </div>

          {authError && (
            <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F] transition-colors flex items-center justify-center gap-2.5"
            >
              Masuk dengan Akun Google Admin
            </button>
            <button
              type="button"
              onClick={onBackToPublic}
              className="w-full py-2.5 px-4 text-sm font-medium text-[#171614] border border-stone-300 rounded-lg hover:bg-[#EFECE5] transition-colors flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" />
              Kembali ke Web Publik
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#F7F6F2] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-[#FDFCF9] border border-stone-200 rounded-xl p-8 space-y-5">
          <div className="flex items-center gap-3 text-red-700">
            <Shield className="w-6 h-6" />
            <h1 className="font-serif text-2xl font-semibold">Akses Admin Ditolak</h1>
          </div>
          <p className="text-sm text-[#5C5852] leading-relaxed">
            Akun <span className="font-semibold text-[#171614]">{user.email}</span> belum terdaftar sebagai pengelola resmi KAWANTRA. Hubungi admin utama ({PRIMARY_ADMIN_EMAIL}) untuk mendapatkan akses.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={handleSignOut}
              className="px-4 py-2.5 text-sm font-semibold text-white bg-[#171614] rounded-lg hover:bg-stone-800 transition-colors"
            >
              Keluar Akun
            </button>
            <button
              type="button"
              onClick={onBackToPublic}
              className="px-4 py-2.5 text-sm font-medium text-[#171614] border border-stone-300 rounded-lg hover:bg-[#EFECE5] transition-colors"
            >
              Kembali ke Web Publik
            </button>
          </div>
        </div>
      </div>
    );
  }

  const navItems: Array<{
    id: AdminTab;
    label: string;
    icon: React.ReactNode;
    count?: number;
  }> = [
    { id: 'overview', label: 'Ringkasan', icon: <LayoutDashboard className="w-4 h-4" /> },
    {
      id: 'publications',
      label: 'Publikasi',
      icon: <BookOpen className="w-4 h-4" />,
      count: publications.length,
    },
    {
      id: 'programs',
      label: 'Program & Agenda',
      icon: <Calendar className="w-4 h-4" />,
      count: programs.length,
    },
    {
      id: 'works',
      label: 'Arsip Karya',
      icon: <Layers className="w-4 h-4" />,
      count: works.length,
    },
    {
      id: 'inquiries',
      label: 'Pesan Masuk',
      icon: <Inbox className="w-4 h-4" />,
      count: unreadInquiriesCount,
    },
    { id: 'settings', label: 'Pengaturan Web', icon: <Settings className="w-4 h-4" /> },
    { id: 'team', label: 'Tim Admin', icon: <Shield className="w-4 h-4" /> },
  ];

  const tabTitles: Record<AdminTab, string> = {
    overview: 'Ringkasan',
    publications: 'Kelola Publikasi & Jurnal',
    programs: 'Kelola Program & Agenda',
    works: 'Kelola Arsip Karya',
    inquiries: 'Pesan Kolaborasi Masuk',
    settings: 'Pengaturan Web Publik',
    team: 'Manajemen Tim Admin',
  };

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#171614] flex flex-col lg:flex-row">
      {/* Sidebar (260px on desktop) */}
      <aside className="w-full lg:w-64 bg-[#FDFCF9] border-b lg:border-b-0 lg:border-r border-stone-200 flex flex-col justify-between shrink-0">
        <div>
          <div className="h-16 px-5 border-b border-stone-200 flex items-center gap-3">
            <img
              src={activeLogo}
              alt="KAWANTRA"
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain"
            />
            <div className="min-w-0">
              <p className="font-serif text-lg font-bold text-[#114CB6] leading-none">
                KAWANTRA
              </p>
              <p className="text-[11px] font-mono text-[#5C5852] mt-0.5 truncate">
                Admin CMS
              </p>
            </div>
          </div>

          <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === item.id
                    ? 'bg-[#114CB6] text-white'
                    : 'text-[#5C5852] hover:bg-[#EFECE5] hover:text-[#171614]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  {item.icon}
                  {item.label}
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded ${
                      activeTab === item.id
                        ? 'bg-white/20 text-white'
                        : 'bg-[#EFECE5] text-[#171614]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden lg:block p-4 border-t border-stone-200 space-y-3">
          <div className="text-xs">
            <p className="font-semibold text-[#171614] truncate">
              {user.displayName || 'Admin KAWANTRA'}
            </p>
            <p className="text-[#5C5852] truncate">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full py-2 px-3 text-xs font-medium text-[#5C5852] border border-stone-300 rounded-lg hover:bg-[#EFECE5] hover:text-[#171614] transition-colors flex items-center justify-center gap-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar Contract for Admin */}
        <header className="h-16 bg-[#FDFCF9] border-b border-stone-200 px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm min-w-0">
            <span className="text-[#5C5852] hidden sm:inline">Portal Admin</span>
            <span className="text-[#5C5852] hidden sm:inline">/</span>
            <h1 className="font-semibold text-[#171614] truncate">
              {tabTitles[activeTab]}
            </h1>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onBackToPublic}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#114CB6] border border-[#114CB6]/30 rounded-lg hover:bg-[#114CB6] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Lihat Web Publik
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="lg:hidden px-3 py-2 text-xs font-medium text-[#5C5852] border border-stone-300 rounded-lg"
            >
              Keluar
            </button>
          </div>
        </header>

        {/* Toast Notification */}
        {toastMsg && (
          <div className="mx-6 lg:mx-8 mt-4 p-3.5 rounded-lg bg-[#EFECE5] border border-[#114CB6]/30 flex items-center justify-between gap-3 text-xs text-[#171614]">
            <span className="flex items-center gap-2 font-medium">
              <Check className="w-4 h-4 text-[#114CB6]" />
              {toastMsg}
            </span>
            <button type="button" onClick={() => setToastMsg(null)}>
              <X className="w-4 h-4 text-[#5C5852]" />
            </button>
          </div>
        )}

        {formError && (
          <div className="mx-6 lg:mx-8 mt-4 p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-center justify-between gap-3 text-xs text-red-800">
            <span>{formError}</span>
            <button type="button" onClick={() => setFormError(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <main className="flex-1 p-6 lg:p-8 space-y-8">
          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-[#FDFCF9] border border-stone-200 rounded-xl p-5">
                  <p className="text-xs text-[#5C5852] mb-2">Total Publikasi</p>
                  <p className="font-mono tabular-nums text-3xl font-semibold text-[#171614]">
                    {publications.length}
                  </p>
                  <p className="text-xs text-[#5C5852] mt-1 tabular-nums">
                    {publications.filter((p) => p.status === 'published').length} terbit di web publik
                  </p>
                </div>
                <div className="bg-[#FDFCF9] border border-stone-200 rounded-xl p-5">
                  <p className="text-xs text-[#5C5852] mb-2">Program & Agenda</p>
                  <p className="font-mono tabular-nums text-3xl font-semibold text-[#171614]">
                    {programs.length}
                  </p>
                  <p className="text-xs text-[#5C5852] mt-1 tabular-nums">
                    {programs.filter((p) => p.registrationOpen).length} pendaftaran terbuka
                  </p>
                </div>
                <div className="bg-[#FDFCF9] border border-stone-200 rounded-xl p-5">
                  <p className="text-xs text-[#5C5852] mb-2">Arsip Karya</p>
                  <p className="font-mono tabular-nums text-3xl font-semibold text-[#171614]">
                    {works.length}
                  </p>
                  <p className="text-xs text-[#5C5852] mt-1">Katalog kolektif resmi</p>
                </div>
                <div className="bg-[#FDFCF9] border border-stone-200 rounded-xl p-5">
                  <p className="text-xs text-[#5C5852] mb-2">Pesan Baru</p>
                  <p className="font-mono tabular-nums text-3xl font-semibold text-[#114CB6]">
                    {unreadInquiriesCount}
                  </p>
                  <p className="text-xs text-[#5C5852] mt-1 tabular-nums">
                    Dari total {inquiries.length} pesan masuk
                  </p>
                </div>
              </div>

              {/* Starter Seed Banner if Firestore empty */}
              {publications.length === 0 && programs.length === 0 && works.length === 0 && (
                <div className="bg-[#FDFCF9] border border-[#114CB6]/30 rounded-xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                  <div className="space-y-1.5">
                    <h2 className="font-serif text-2xl font-semibold text-[#171614]">
                      Database Firestore Masih Kosong
                    </h2>
                    <p className="text-sm text-[#5C5852] max-w-2xl">
                      Saat ini web publik menampilkan katalog contoh bawaan. Klik tombol di kanan untuk mengisi database Firestore Anda dengan publikasi, program, arsip karya, dan pengaturan awal agar siap diedit langsung.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSeedInitial}
                    disabled={seeding}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Sparkles className="w-4 h-4" />
                    {seeding ? 'Mengisi Data...' : 'Isi Data Awal ke Firestore'}
                  </button>
                </div>
              )}

              {/* Quick Actions */}
              <div className="bg-[#FDFCF9] border border-stone-200 rounded-xl p-6">
                <h2 className="font-serif text-xl font-semibold text-[#171614] mb-4">
                  Aksi Cepat Pengelolaan
                </h2>
                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('publications');
                      setEditingPub({
                        title: '',
                        slug: '',
                        category: 'Esai Kuratorial',
                        excerpt: '',
                        body: '',
                        coverImage: JOURNAL_INDIGO_IMAGE,
                        authorName: user.displayName || 'Redaksi KAWANTRA',
                        readTimeMinutes: 5,
                        featured: false,
                        status: 'published',
                        publishedDateLabel: 'Desember 2026',
                      });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F] transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Tulis Publikasi Baru
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('programs');
                      setEditingProg({
                        title: '',
                        programType: 'Pameran',
                        scheduleLabel: '',
                        location: 'Paviliun KAWANTRA',
                        summary: '',
                        coverImage: HERO_PAVILION_IMAGE,
                        capacityLabel: 'Terbuka untuk Umum',
                        registrationOpen: true,
                        status: 'published',
                      });
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#171614] border border-stone-300 rounded-lg hover:bg-[#EFECE5] transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Tambah Program / Agenda
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('settings')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#171614] border border-stone-300 rounded-lg hover:bg-[#EFECE5] transition-colors"
                  >
                    <Edit3 className="w-4 h-4" />
                    Ubah Teks Beranda Publik
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* PUBLICATIONS TAB */}
          {activeTab === 'publications' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3 flex-1">
                  <div className="relative flex-1 min-w-[220px] max-w-sm">
                    <Search className="w-4 h-4 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari judul, kategori, penulis..."
                      className="w-full pl-9 pr-3 py-2 text-xs bg-[#FDFCF9] border border-stone-300 rounded-lg focus:outline-none focus:border-[#114CB6]"
                    />
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-[#EFECE5] rounded-lg">
                    {(['all', 'published', 'draft', 'archived'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          statusFilter === st
                            ? 'bg-[#FDFCF9] text-[#114CB6] shadow-xs'
                            : 'text-[#5C5852]'
                        }`}
                      >
                        {st === 'all' ? 'Semua' : STATUS_LABELS[st]}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setEditingPub({
                      title: '',
                      slug: '',
                      category: 'Esai Kuratorial',
                      excerpt: '',
                      body: '',
                      coverImage: JOURNAL_INDIGO_IMAGE,
                      authorName: user.displayName || 'Redaksi KAWANTRA',
                      readTimeMinutes: 5,
                      featured: false,
                      status: 'published',
                      publishedDateLabel: 'Desember 2026',
                    });
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F] transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Publikasi Baru
                </button>
              </div>

              <div className="bg-[#FDFCF9] border border-stone-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 text-[11px] font-mono uppercase tracking-wider text-[#5C5852]">
                      <th className="py-3 px-4">Judul Publikasi</th>
                      <th className="py-3 px-4">Kategori</th>
                      <th className="py-3 px-4">Penulis</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 text-xs">
                    {filteredPublications.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-[#5C5852]">
                          Belum ada publikasi tersimpan di Firestore. Klik "Publikasi Baru" untuk menulis terbitan pertama.
                        </td>
                      </tr>
                    ) : (
                      filteredPublications.map((pub) => (
                        <tr key={pub.id} className="hover:bg-[#F7F6F2]/70 transition-colors">
                          <td className="py-3 px-4 font-medium text-[#171614] max-w-xs">
                            <p className="truncate">{pub.title}</p>
                            {pub.featured && (
                              <span className="text-[11px] text-[#114CB6]">Utama (Featured)</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-[#5C5852] whitespace-nowrap">
                            {pub.category}
                          </td>
                          <td className="py-3 px-4 text-[#5C5852] whitespace-nowrap">
                            {pub.authorName}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`font-medium ${
                                pub.status === 'published'
                                  ? 'text-emerald-700'
                                  : pub.status === 'draft'
                                  ? 'text-amber-700'
                                  : 'text-[#5C5852]'
                              }`}
                            >
                              {STATUS_LABELS[pub.status]}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setFormError(null);
                                  setEditingPub(pub);
                                }}
                                className="p-1.5 text-[#5C5852] hover:text-[#114CB6] rounded"
                                aria-label="Edit publikasi"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    type: 'pub',
                                    id: pub.id,
                                    label: pub.title,
                                  })
                                }
                                className="p-1.5 text-[#5C5852] hover:text-red-700 rounded"
                                aria-label="Hapus publikasi"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PROGRAMS TAB */}
          {activeTab === 'programs' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari program atau lokasi..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-[#FDFCF9] border border-stone-300 rounded-lg focus:outline-none focus:border-[#114CB6]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setEditingProg({
                      title: '',
                      programType: 'Pameran',
                      scheduleLabel: '',
                      location: 'Paviliun KAWANTRA',
                      summary: '',
                      coverImage: HERO_PAVILION_IMAGE,
                      capacityLabel: 'Terbuka untuk Umum',
                      registrationOpen: true,
                      status: 'published',
                    });
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F] transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Program Baru
                </button>
              </div>

              <div className="bg-[#FDFCF9] border border-stone-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 text-[11px] font-mono uppercase tracking-wider text-[#5C5852]">
                      <th className="py-3 px-4">Nama Program</th>
                      <th className="py-3 px-4">Jenis</th>
                      <th className="py-3 px-4">Jadwal</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 text-xs">
                    {filteredPrograms.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-[#5C5852]">
                          Belum ada program tersimpan.
                        </td>
                      </tr>
                    ) : (
                      filteredPrograms.map((prog) => (
                        <tr key={prog.id} className="hover:bg-[#F7F6F2]/70 transition-colors">
                          <td className="py-3 px-4 font-medium text-[#171614] max-w-xs truncate">
                            {prog.title}
                          </td>
                          <td className="py-3 px-4 text-[#5C5852]">{prog.programType}</td>
                          <td className="py-3 px-4 text-[#5C5852]">{prog.scheduleLabel}</td>
                          <td className="py-3 px-4">
                            <span
                              className={`font-medium ${
                                prog.status === 'published'
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {STATUS_LABELS[prog.status]}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setFormError(null);
                                  setEditingProg(prog);
                                }}
                                className="p-1.5 text-[#5C5852] hover:text-[#114CB6]"
                                aria-label="Edit program"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    type: 'prog',
                                    id: prog.id,
                                    label: prog.title,
                                  })
                                }
                                className="p-1.5 text-[#5C5852] hover:text-red-700"
                                aria-label="Hapus program"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* WORKS TAB */}
          {activeTab === 'works' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-[#5C5852] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari karya, perupa, nomor aksesi..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-[#FDFCF9] border border-stone-300 rounded-lg focus:outline-none focus:border-[#114CB6]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setFormError(null);
                    setEditingWork({
                      title: '',
                      creatorName: '',
                      medium: '',
                      year: '2026',
                      accessionCode: `ACC. 2026.0${works.length + 1}`,
                      description: '',
                      coverImage: JOURNAL_INDIGO_IMAGE,
                      status: 'published',
                    });
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F] transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Tambah Karya
                </button>
              </div>

              <div className="bg-[#FDFCF9] border border-stone-200 rounded-xl overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-stone-200 text-[11px] font-mono uppercase tracking-wider text-[#5C5852]">
                      <th className="py-3 px-4">Kode Aksesi</th>
                      <th className="py-3 px-4">Judul Karya</th>
                      <th className="py-3 px-4">Perupa</th>
                      <th className="py-3 px-4">Tahun</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-200 text-xs">
                    {filteredWorks.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-[#5C5852]">
                          Belum ada arsip karya tersimpan.
                        </td>
                      </tr>
                    ) : (
                      filteredWorks.map((work) => (
                        <tr key={work.id} className="hover:bg-[#F7F6F2]/70 transition-colors">
                          <td className="py-3 px-4 font-mono text-[#114CB6]">
                            {work.accessionCode}
                          </td>
                          <td className="py-3 px-4 font-medium text-[#171614] max-w-xs truncate">
                            {work.title}
                          </td>
                          <td className="py-3 px-4 text-[#5C5852]">{work.creatorName}</td>
                          <td className="py-3 px-4 font-mono tabular-nums text-[#5C5852]">
                            {work.year}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`font-medium ${
                                work.status === 'published'
                                  ? 'text-emerald-700'
                                  : 'text-amber-700'
                              }`}
                            >
                              {STATUS_LABELS[work.status]}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setFormError(null);
                                  setEditingWork(work);
                                }}
                                className="p-1.5 text-[#5C5852] hover:text-[#114CB6]"
                                aria-label="Edit karya"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmDelete({
                                    type: 'work',
                                    id: work.id,
                                    label: work.title,
                                  })
                                }
                                className="p-1.5 text-[#5C5852] hover:text-red-700"
                                aria-label="Hapus karya"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* INQUIRIES TAB */}
          {activeTab === 'inquiries' && (
            <div className="bg-[#FDFCF9] border border-stone-200 rounded-xl overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-200 text-[11px] font-mono uppercase tracking-wider text-[#5C5852]">
                    <th className="py-3 px-4">Pengirim</th>
                    <th className="py-3 px-4">Topik</th>
                    <th className="py-3 px-4">Pesan</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200 text-xs">
                  {inquiries.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-[#5C5852]">
                        Belum ada pesan kolaborasi dari pengunjung web publik.
                      </td>
                    </tr>
                  ) : (
                    inquiries.map((inq) => (
                      <tr key={inq.id} className="hover:bg-[#F7F6F2]/70 transition-colors">
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#171614]">{inq.senderName}</p>
                          <p className="text-[#5C5852]">{inq.senderEmail}</p>
                        </td>
                        <td className="py-3 px-4 text-[#114CB6] font-medium whitespace-nowrap">
                          {inq.topic}
                        </td>
                        <td className="py-3 px-4 text-[#5C5852] max-w-md">
                          <p className="line-clamp-2">{inq.message}</p>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`font-medium ${
                              inq.status === 'new'
                                ? 'text-[#114CB6]'
                                : inq.status === 'resolved'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {INQUIRY_STATUS_LABELS[inq.status]}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setTriagingInquiry(inq);
                                setTriageStatus(inq.status);
                                setTriageNote(inq.adminNote || '');
                              }}
                              className="px-2.5 py-1 text-xs font-semibold text-[#114CB6] border border-[#114CB6]/30 rounded hover:bg-[#114CB6] hover:text-white transition-colors"
                            >
                              Tindak Lanjut
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmDelete({
                                  type: 'inquiry',
                                  id: inq.id,
                                  label: inq.senderName,
                                })
                              }
                              className="p-1.5 text-[#5C5852] hover:text-red-700"
                              aria-label="Hapus pesan"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* SITE SETTINGS TAB */}
          {activeTab === 'settings' && (
            <form
              onSubmit={handleSaveSettings}
              className="bg-[#FDFCF9] border border-stone-200 rounded-xl p-6 lg:p-8 max-w-3xl space-y-5"
            >
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#171614]">
                  Identitas & Teks Web Publik
                </h2>
                <p className="text-xs text-[#5C5852] mt-1">
                  Perubahan di halaman ini langsung memperbarui tampilan beranda web publik KAWANTRA.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Judul Brand</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={settingsDraft.brandTitle}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, brandTitle: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Subjudul Brand</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={settingsDraft.brandSubtitle}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, brandSubtitle: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
                  />
                </div>
              </div>

              <MediaInputField
                label="Logo Website (KAWANTRA)"
                value={settingsDraft.logoUrl || KAWANTRA_LOGO_IMAGE}
                onChange={(nextUrl) =>
                  setSettingsDraft({ ...settingsDraft, logoUrl: nextUrl })
                }
                defaultResetUrl={KAWANTRA_LOGO_IMAGE}
                resetLabel="Kembalikan Logo Bawaan"
                previewSquare={true}
              />

              <div>
                <label className="block text-xs font-semibold mb-1.5">Eyebrow Hero</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={settingsDraft.heroEyebrow}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroEyebrow: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Headline Utama Hero</label>
                <input
                  type="text"
                  required
                  minLength={5}
                  maxLength={200}
                  value={settingsDraft.heroHeadline}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroHeadline: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Deskripsi Hero</label>
                <textarea
                  required
                  minLength={10}
                  maxLength={600}
                  rows={3}
                  value={settingsDraft.heroDescription}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, heroDescription: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Judul Manifesto</label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={160}
                  value={settingsDraft.manifestoTitle}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, manifestoTitle: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">Isi Manifesto</label>
                <textarea
                  required
                  minLength={20}
                  maxLength={2000}
                  rows={5}
                  value={settingsDraft.manifestoBody}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, manifestoBody: e.target.value })
                  }
                  className="w-full px-3.5 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Jam Operasional</label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.galleryHours}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, galleryHours: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Lokasi Studio</label>
                  <input
                    type="text"
                    required
                    value={settingsDraft.galleryLocation}
                    onChange={(e) =>
                      setSettingsDraft({
                        ...settingsDraft,
                        galleryLocation: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">Email Kontak</label>
                  <input
                    type="email"
                    required
                    value={settingsDraft.contactEmail}
                    onChange={(e) =>
                      setSettingsDraft({ ...settingsDraft, contactEmail: e.target.value })
                    }
                    className="w-full px-3.5 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F] disabled:opacity-60 transition-colors"
              >
                {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan Web'}
              </button>
            </form>
          )}

          {/* TEAM ADMIN TAB */}
          {activeTab === 'team' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 bg-[#FDFCF9] border border-stone-200 rounded-xl overflow-hidden">
                <div className="px-5 py-4 border-b border-stone-200">
                  <h2 className="font-serif text-xl font-semibold text-[#171614]">
                    Daftar Pengelola Aktif
                  </h2>
                </div>
                <div className="divide-y divide-stone-200 text-xs">
                  <div className="p-4 flex items-center justify-between gap-4">
                    <div>
                      <p className="font-semibold text-[#171614]">
                        Pemilik Utama ({PRIMARY_ADMIN_EMAIL})
                      </p>
                      <p className="text-[#5C5852]">Super Admin Terverifikasi</p>
                    </div>
                    <span className="font-mono text-[#114CB6]">super_admin</span>
                  </div>
                  {admins.map((adm) => (
                    <div key={adm.id} className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold text-[#171614]">
                          {adm.name} ({adm.email})
                        </p>
                        <p className="font-mono text-[11px] text-[#5C5852]">UID: {adm.id}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-[#5C5852]">{adm.role}</span>
                        {adm.id !== user.uid && (
                          <button
                            type="button"
                            onClick={() => void removeAdminMember(adm.id)}
                            className="p-1 text-red-700 hover:bg-red-50 rounded"
                            aria-label="Hapus admin"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={handleAddAdmin}
                className="lg:col-span-5 bg-[#FDFCF9] border border-stone-200 rounded-xl p-6 space-y-4"
              >
                <h3 className="font-serif text-xl font-semibold text-[#171614]">
                  Daftarkan Editor / Admin
                </h3>
                <div>
                  <label className="block text-xs font-semibold mb-1">Firebase User UID</label>
                  <input
                    type="text"
                    required
                    value={newAdminUid}
                    onChange={(e) => setNewAdminUid(e.target.value)}
                    placeholder="Contoh: xYz123AbC..."
                    className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Email Google</label>
                  <input
                    type="email"
                    required
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Peran</label>
                  <select
                    value={newAdminRole}
                    onChange={(e) => setNewAdminRole(e.target.value as AdminRole)}
                    className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                  >
                    <option value="editor">Editor</option>
                    <option value="super_admin">Super Admin</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="w-full py-2.5 text-xs font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F]"
                >
                  Tambahkan Anggota Admin
                </button>
              </form>
            </div>
          )}
        </main>
      </div>

      {/* PUBLICATION EDITOR MODAL */}
      {editingPub && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePublication}
            className="bg-[#FDFCF9] border border-stone-200 rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h2 className="font-serif text-2xl font-semibold">
                {editingPub.id ? 'Edit Publikasi' : 'Publikasi Baru'}
              </h2>
              <button type="button" onClick={() => setEditingPub(null)}>
                <X className="w-5 h-5 text-[#5C5852]" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Judul</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={180}
                value={editingPub.title || ''}
                onChange={(e) =>
                  setEditingPub({
                    ...editingPub,
                    title: e.target.value,
                    slug: editingPub.id ? editingPub.slug : slugifyTitle(e.target.value),
                  })
                }
                className="w-full px-3 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Kategori</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={60}
                  value={editingPub.category || ''}
                  onChange={(e) => setEditingPub({ ...editingPub, category: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Penulis</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={editingPub.authorName || ''}
                  onChange={(e) => setEditingPub({ ...editingPub, authorName: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Label Tanggal</label>
                <input
                  type="text"
                  maxLength={60}
                  value={editingPub.publishedDateLabel || ''}
                  onChange={(e) =>
                    setEditingPub({ ...editingPub, publishedDateLabel: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Status Terbit</label>
                <select
                  value={editingPub.status || 'published'}
                  onChange={(e) =>
                    setEditingPub({ ...editingPub, status: e.target.value as ContentStatus })
                  }
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                >
                  <option value="published">Terbit (Publik)</option>
                  <option value="draft">Draf</option>
                  <option value="archived">Diarsipkan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Waktu Baca (Menit)</label>
                <input
                  type="number"
                  min={1}
                  max={120}
                  value={editingPub.readTimeMinutes || 5}
                  onChange={(e) =>
                    setEditingPub({ ...editingPub, readTimeMinutes: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg font-mono"
                />
              </div>
              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(editingPub.featured)}
                    onChange={(e) => setEditingPub({ ...editingPub, featured: e.target.checked })}
                  />
                  Jadikan Artikel Utama
                </label>
              </div>
            </div>

            <MediaInputField
              label="Gambar Sampul Publikasi"
              value={editingPub.coverImage || ''}
              onChange={(nextUrl) => setEditingPub({ ...editingPub, coverImage: nextUrl })}
              showPresets={true}
            />

            <div>
              <label className="block text-xs font-semibold mb-1">Ringkasan (10–400 karakter)</label>
              <textarea
                required
                minLength={10}
                maxLength={400}
                rows={2}
                value={editingPub.excerpt || ''}
                onChange={(e) => setEditingPub({ ...editingPub, excerpt: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Isi Lengkap Artikel (minimal 20 karakter)</label>
              <textarea
                required
                minLength={20}
                maxLength={12000}
                rows={7}
                value={editingPub.body || ''}
                onChange={(e) => setEditingPub({ ...editingPub, body: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg leading-relaxed"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingPub(null)}
                className="px-4 py-2 text-xs font-medium border border-stone-300 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingForm}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F]"
              >
                {savingForm ? 'Menyimpan...' : 'Simpan Publikasi'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* PROGRAM EDITOR MODAL */}
      {editingProg && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveProgram}
            className="bg-[#FDFCF9] border border-stone-200 rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h2 className="font-serif text-2xl font-semibold">
                {editingProg.id ? 'Edit Program' : 'Program Baru'}
              </h2>
              <button type="button" onClick={() => setEditingProg(null)}>
                <X className="w-5 h-5 text-[#5C5852]" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Judul Program</label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={editingProg.title || ''}
                onChange={(e) => setEditingProg({ ...editingProg, title: e.target.value })}
                className="w-full px-3 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Jenis Program</label>
                <input
                  type="text"
                  required
                  value={editingProg.programType || ''}
                  onChange={(e) =>
                    setEditingProg({ ...editingProg, programType: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Jadwal</label>
                <input
                  type="text"
                  required
                  value={editingProg.scheduleLabel || ''}
                  onChange={(e) =>
                    setEditingProg({ ...editingProg, scheduleLabel: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Lokasi</label>
                <input
                  type="text"
                  required
                  value={editingProg.location || ''}
                  onChange={(e) => setEditingProg({ ...editingProg, location: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Kapasitas</label>
                <input
                  type="text"
                  value={editingProg.capacityLabel || ''}
                  onChange={(e) =>
                    setEditingProg({ ...editingProg, capacityLabel: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>
            </div>

            <MediaInputField
              label="Gambar Program"
              value={editingProg.coverImage || ''}
              onChange={(nextUrl) =>
                setEditingProg({ ...editingProg, coverImage: nextUrl })
              }
              showPresets={true}
            />

            <div>
              <label className="block text-xs font-semibold mb-1">Status</label>
              <select
                value={editingProg.status || 'published'}
                onChange={(e) =>
                  setEditingProg({ ...editingProg, status: e.target.value as ContentStatus })
                }
                className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
              >
                <option value="published">Terbit</option>
                <option value="draft">Draf</option>
                <option value="archived">Diarsipkan</option>
              </select>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editingProg.registrationOpen)}
                onChange={(e) =>
                  setEditingProg({ ...editingProg, registrationOpen: e.target.checked })
                }
              />
              Pendaftaran Terbuka untuk Publik
            </label>

            <div>
              <label className="block text-xs font-semibold mb-1">Ringkasan Program</label>
              <textarea
                required
                minLength={10}
                maxLength={600}
                rows={4}
                value={editingProg.summary || ''}
                onChange={(e) => setEditingProg({ ...editingProg, summary: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingProg(null)}
                className="px-4 py-2 text-xs font-medium border border-stone-300 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingForm}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F]"
              >
                {savingForm ? 'Menyimpan...' : 'Simpan Program'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* WORK EDITOR MODAL */}
      {editingWork && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveWork}
            className="bg-[#FDFCF9] border border-stone-200 rounded-xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h2 className="font-serif text-2xl font-semibold">
                {editingWork.id ? 'Edit Arsip Karya' : 'Tambah Karya Baru'}
              </h2>
              <button type="button" onClick={() => setEditingWork(null)}>
                <X className="w-5 h-5 text-[#5C5852]" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Judul Karya</label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={160}
                  value={editingWork.title || ''}
                  onChange={(e) => setEditingWork({ ...editingWork, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Kode Aksesi</label>
                <input
                  type="text"
                  required
                  value={editingWork.accessionCode || ''}
                  onChange={(e) =>
                    setEditingWork({ ...editingWork, accessionCode: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Perupa / Kolektif</label>
                <input
                  type="text"
                  required
                  value={editingWork.creatorName || ''}
                  onChange={(e) =>
                    setEditingWork({ ...editingWork, creatorName: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Medium</label>
                <input
                  type="text"
                  required
                  value={editingWork.medium || ''}
                  onChange={(e) => setEditingWork({ ...editingWork, medium: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Tahun</label>
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={12}
                  value={editingWork.year || ''}
                  onChange={(e) => setEditingWork({ ...editingWork, year: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg font-mono"
                />
              </div>
            </div>

            <MediaInputField
              label="Foto Karya Seni"
              value={editingWork.coverImage || ''}
              onChange={(nextUrl) =>
                setEditingWork({ ...editingWork, coverImage: nextUrl })
              }
              showPresets={true}
            />

            <div>
              <label className="block text-xs font-semibold mb-1">Status</label>
              <select
                value={editingWork.status || 'published'}
                onChange={(e) =>
                  setEditingWork({ ...editingWork, status: e.target.value as ContentStatus })
                }
                className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
              >
                <option value="published">Terbit</option>
                <option value="draft">Draf</option>
                <option value="archived">Diarsipkan</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Deskripsi Karya</label>
              <textarea
                required
                minLength={10}
                maxLength={1200}
                rows={4}
                value={editingWork.description || ''}
                onChange={(e) => setEditingWork({ ...editingWork, description: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingWork(null)}
                className="px-4 py-2 text-xs font-medium border border-stone-300 rounded-lg"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingForm}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F]"
              >
                {savingForm ? 'Menyimpan...' : 'Simpan Karya'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* INQUIRY TRIAGE MODAL */}
      {triagingInquiry && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveTriage}
            className="bg-[#FDFCF9] border border-stone-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <h2 className="font-serif text-2xl font-semibold">Tindak Lanjut Pesan</h2>
              <button type="button" onClick={() => setTriagingInquiry(null)}>
                <X className="w-5 h-5 text-[#5C5852]" />
              </button>
            </div>

            <div className="p-4 rounded-lg bg-[#F7F6F2] border border-stone-200 text-xs space-y-2">
              <p className="font-semibold text-[#171614]">
                {triagingInquiry.senderName} ({triagingInquiry.senderEmail})
              </p>
              <p className="text-[#114CB6] font-medium">{triagingInquiry.topic}</p>
              <p className="text-[#5C5852] leading-relaxed">{triagingInquiry.message}</p>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Status Penanganan</label>
              <select
                value={triageStatus}
                onChange={(e) => setTriageStatus(e.target.value as InquiryStatus)}
                className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
              >
                <option value="new">Baru</option>
                <option value="reviewed">Ditinjau</option>
                <option value="resolved">Selesai</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1">Catatan Internal Admin</label>
              <textarea
                rows={3}
                maxLength={500}
                value={triageNote}
                onChange={(e) => setTriageNote(e.target.value)}
                placeholder="Catatan tindak lanjut tim..."
                className="w-full px-3 py-2 text-xs bg-[#F7F6F2] border border-stone-300 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setTriagingInquiry(null)}
                className="px-4 py-2 text-xs font-medium border border-stone-300 rounded-lg"
              >
                Tutup
              </button>
              <button
                type="submit"
                disabled={savingForm}
                className="px-5 py-2 text-xs font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F]"
              >
                Simpan Status
              </button>
            </div>
          </form>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-[#FDFCF9] border border-stone-200 rounded-xl max-w-sm w-full p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold text-[#171614]">
              Hapus Data Ini?
            </h2>
            <p className="text-xs text-[#5C5852] leading-relaxed">
              Anda yakin ingin menghapus <span className="font-semibold text-[#171614]">"{confirmDelete.label}"</span>? Tindakan ini tidak dapat dibatalkan.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-4 py-2 text-xs font-medium border border-stone-300 rounded-lg"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleExecuteDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800"
              >
                Ya, Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  MapPin,
  Menu,
  X,
} from 'lucide-react';
import {
  DEFAULT_PROGRAMS,
  DEFAULT_PUBLICATIONS,
  DEFAULT_WORKS,
  HERO_PAVILION_IMAGE,
  KAWANTRA_LOGO_IMAGE,
} from '../data/defaultShowcase';
import { submitPublicInquiry } from '../lib/kawantraService';
import type {
  ProgramItem,
  PublicationItem,
  SiteSettings,
  WorkItem,
} from '../types/kawantra';
import { ResilientImage } from './ResilientImage';

interface PublicSiteProps {
  settings: SiteSettings;
  publications: PublicationItem[];
  programs: ProgramItem[];
  works: WorkItem[];
  loading: boolean;
  onOpenAdmin: () => void;
}

export function PublicSite({
  settings,
  publications,
  programs,
  works,
  loading,
  onOpenAdmin,
}: PublicSiteProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua');
  const [activePublication, setActivePublication] = useState<PublicationItem | null>(null);
  const [activeWork, setActiveWork] = useState<WorkItem | null>(null);

  // Inquiry Form State
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [topic, setTopic] = useState('Kolaborasi Karya');
  const [message, setMessage] = useState('');
  const [submittingInquiry, setSubmittingInquiry] = useState(false);
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const [inquirySuccess, setInquirySuccess] = useState(false);

  // Merge Firestore data with rich curated fallback if Firestore has no published items yet
  const visiblePublications = useMemo(
    () => (publications.length > 0 ? publications : DEFAULT_PUBLICATIONS),
    [publications]
  );

  const visiblePrograms = useMemo(
    () => (programs.length > 0 ? programs : DEFAULT_PROGRAMS),
    [programs]
  );

  const visibleWorks = useMemo(
    () => (works.length > 0 ? works : DEFAULT_WORKS),
    [works]
  );

  const categories = useMemo(() => {
    const unique = Array.from(new Set(visiblePublications.map((p) => p.category)));
    return ['Semua', ...unique];
  }, [visiblePublications]);

  const filteredPublications = useMemo(() => {
    if (selectedCategory === 'Semua') return visiblePublications;
    return visiblePublications.filter((p) => p.category === selectedCategory);
  }, [visiblePublications, selectedCategory]);

  const leadPublication = useMemo(() => {
    return (
      filteredPublications.find((p) => p.featured) || filteredPublications[0] || null
    );
  }, [filteredPublications]);

  const secondaryPublications = useMemo(() => {
    if (!leadPublication) return [];
    return filteredPublications.filter((p) => p.id !== leadPublication.id);
  }, [filteredPublications, leadPublication]);

  const handleProgramInquiry = (prog: ProgramItem) => {
    setTopic('Pendaftaran Program');
    setMessage(
      `Halo tim KAWANTRA, saya ingin mendapatkan informasi lebih lanjut atau mendaftar untuk program "${prog.title}" (${prog.scheduleLabel}).`
    );
    setInquirySuccess(false);
    setInquiryError(null);
    const el = document.getElementById('kolaborasi');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setInquiryError(null);
    setInquirySuccess(false);
    setSubmittingInquiry(true);
    try {
      await submitPublicInquiry({ senderName, senderEmail, topic, message });
      setInquirySuccess(true);
      setSenderName('');
      setSenderEmail('');
      setMessage('');
    } catch (err) {
      setInquiryError(
        err instanceof Error ? err.message : 'Gagal mengirim pesan. Coba lagi.'
      );
    } finally {
      setSubmittingInquiry(false);
    }
  };

  const activeLogo = settings.logoUrl || KAWANTRA_LOGO_IMAGE;

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-[#171614] flex flex-col">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-40 bg-[#F7F6F2]/95 backdrop-blur-sm border-b border-stone-200/90">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="flex items-center gap-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#114CB6] rounded"
          >
            <img
              src={activeLogo}
              alt="KAWANTRA"
              referrerPolicy="no-referrer"
              className="w-8 h-8 object-contain"
            />
            <span className="font-serif text-2xl font-bold tracking-tight text-[#114CB6]">
              {settings.brandTitle}
            </span>
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5852]"
          >
            <a
              href="#publikasi"
              className="hover:text-[#114CB6] hover:underline underline-offset-8 decoration-[#114CB6] transition-colors whitespace-nowrap shrink-0"
            >
              Publikasi
            </a>
            <a
              href="#program"
              className="hover:text-[#114CB6] hover:underline underline-offset-8 decoration-[#114CB6] transition-colors whitespace-nowrap shrink-0"
            >
              Program
            </a>
            <a
              href="#karya"
              className="hover:text-[#114CB6] hover:underline underline-offset-8 decoration-[#114CB6] transition-colors whitespace-nowrap shrink-0"
            >
              Arsip Karya
            </a>
            <a
              href="#tentang"
              className="hover:text-[#114CB6] hover:underline underline-offset-8 decoration-[#114CB6] transition-colors whitespace-nowrap shrink-0"
            >
              Tentang
            </a>
            <a
              href="#kolaborasi"
              className="hover:text-[#114CB6] hover:underline underline-offset-8 decoration-[#114CB6] transition-colors whitespace-nowrap shrink-0"
            >
              Kolaborasi
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#114CB6]"
            >
              Portal Admin
              <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Buka menu navigasi"
              className="md:hidden p-2.5 text-[#171614] border border-stone-300 rounded-lg hover:bg-stone-200/60 transition-colors"
            >
              {mobileNavOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Drawer */}
        {mobileNavOpen && (
          <div className="md:hidden bg-[#FDFCF9] border-t border-stone-200 px-6 py-4 space-y-3">
            <div className="flex flex-col space-y-2.5 text-sm font-medium text-[#171614]">
              <a href="#publikasi" onClick={() => setMobileNavOpen(false)} className="py-1.5">
                Publikasi
              </a>
              <a href="#program" onClick={() => setMobileNavOpen(false)} className="py-1.5">
                Program
              </a>
              <a href="#karya" onClick={() => setMobileNavOpen(false)} className="py-1.5">
                Arsip Karya
              </a>
              <a href="#tentang" onClick={() => setMobileNavOpen(false)} className="py-1.5">
                Tentang
              </a>
              <a href="#kolaborasi" onClick={() => setMobileNavOpen(false)} className="py-1.5">
                Kolaborasi
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileNavOpen(false);
                onOpenAdmin();
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F] transition-colors"
            >
              Masuk ke Portal Admin
            </button>
          </div>
        )}
      </header>

      <main id="top" className="flex-1">
        {/* Hero Split */}
        <section className="max-w-7xl mx-auto px-6 lg:px-10 pt-10 pb-14 lg:pt-14 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div>
                {/* Official Brand Crest Lockup in Hero */}
                <div className="inline-flex items-center gap-4 mb-8 bg-[#FDFCF9] border border-stone-200/90 rounded-xl p-3 pr-5">
                  <img
                    src={activeLogo}
                    alt="KAWANTRA — The Collective Aura"
                    referrerPolicy="no-referrer"
                    className="w-16 h-16 object-contain rounded-lg"
                  />
                  <div>
                    <p className="font-serif text-xl font-bold tracking-tight text-[#114CB6]">
                      {settings.brandTitle}
                    </p>
                    <p className="text-xs font-medium tracking-widest uppercase text-[#5C5852]">
                      {settings.brandSubtitle}
                    </p>
                  </div>
                </div>

                <p className="text-xs font-mono uppercase tracking-widest text-[#114CB6] mb-3">
                  {settings.heroEyebrow}
                </p>
                <h1 className="font-serif text-[clamp(2.25rem,4vw,3.75rem)] font-semibold leading-[1.08] tracking-tight text-[#171614] text-balance mb-5">
                  {settings.heroHeadline}
                </h1>
                <p className="text-base lg:text-lg text-[#5C5852] leading-relaxed max-w-xl">
                  {settings.heroDescription}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-5 pt-2">
                <a
                  href="#publikasi"
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F] transition-colors whitespace-nowrap shrink-0"
                >
                  Jelajahi Publikasi
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href="#kolaborasi"
                  className="inline-flex items-center gap-2 px-2 py-2 text-sm font-semibold text-[#171614] hover:text-[#114CB6] transition-colors whitespace-nowrap shrink-0"
                >
                  Ajukan Kolaborasi
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col">
              <div className="flex-1 min-h-[320px] lg:min-h-[460px] rounded-xl overflow-hidden border border-stone-200/90 bg-[#EFECE5]">
                <ResilientImage
                  src={HERO_PAVILION_IMAGE}
                  alt="Paviliun Kolektif KAWANTRA — The Collective Aura"
                  className="w-full h-full object-cover"
                  aspectClassName="h-full"
                  fallbackLabel="Paviliun Budaya KAWANTRA"
                />
              </div>
              <p className="text-xs font-serif italic text-[#5C5852] mt-2.5">
                Fig. 1 — Ruang pamer utama dan instalasi tekstil indigo kolektif di Paviliun KAWANTRA.
              </p>
            </div>
          </div>

          {/* Operational Utility Strip (4 columns below Hero Split) */}
          <div className="mt-12 border-y border-stone-300/80 py-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#5C5852] mb-1">
                Jam Kunjungan Ruang
              </p>
              <p className="text-sm font-medium text-[#171614]">{settings.galleryHours}</p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#5C5852] mb-1">
                Lokasi Studio & Galeri
              </p>
              <p className="text-sm font-medium text-[#171614]">{settings.galleryLocation}</p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#5C5852] mb-1">
                Arsip Terbitan Aktif
              </p>
              <p className="text-sm font-medium text-[#171614] tabular-nums">
                {visiblePublications.length} Publikasi · {visibleWorks.length} Karya Terarsip
              </p>
            </div>
            <div>
              <p className="text-[11px] font-mono uppercase tracking-widest text-[#5C5852] mb-1">
                Korespondensi Kuratorial
              </p>
              <a
                href={`mailto:${settings.contactEmail}`}
                className="text-sm font-medium text-[#114CB6] hover:underline"
              >
                {settings.contactEmail}
              </a>
            </div>
          </div>
        </section>

        {/* Section 1: Publikasi & Jurnal */}
        <section id="publikasi" className="max-w-7xl mx-auto px-6 lg:px-10 py-14 border-b border-stone-200">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-[#114CB6] mb-2">
                01. Jurnal & Publikasi Editorial
              </p>
              <h2 className="font-serif text-3xl lg:text-4xl font-semibold text-[#171614]">
                Wacana, Esai & Catatan Proses
              </h2>
            </div>

            {/* Interactive Filter Tabs (Allowed as functional controls) */}
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-[#EFECE5] rounded-lg">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === cat
                      ? 'bg-[#FDFCF9] text-[#114CB6] shadow-sm'
                      : 'text-[#5C5852] hover:text-[#171614]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 h-96 bg-[#EFECE5] rounded-xl animate-pulse" />
              <div className="lg:col-span-5 space-y-6">
                <div className="h-44 bg-[#EFECE5] rounded-xl animate-pulse" />
                <div className="h-44 bg-[#EFECE5] rounded-xl animate-pulse" />
              </div>
            </div>
          ) : leadPublication ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Tier 1: Lead Story (>=1.3x visual weight) */}
              <article className="lg:col-span-7 bg-[#FDFCF9] border border-stone-200/90 rounded-xl overflow-hidden group">
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#EFECE5]">
                  <ResilientImage
                    src={leadPublication.coverImage}
                    alt={leadPublication.title}
                    className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    aspectClassName="aspect-[16/10]"
                    fallbackLabel={leadPublication.title}
                  />
                </div>
                <div className="p-7 lg:p-8">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5852] mb-3">
                    <span className="font-semibold text-[#114CB6]">{leadPublication.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{leadPublication.publishedDateLabel || 'Terbitan Terbaru'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{leadPublication.readTimeMinutes} menit baca</span>
                  </div>
                  <h3 className="font-serif text-2xl lg:text-3xl font-semibold text-[#171614] leading-snug mb-3 text-balance">
                    {leadPublication.title}
                  </h3>
                  <p className="text-sm lg:text-base text-[#5C5852] leading-relaxed mb-6">
                    {leadPublication.excerpt}
                  </p>
                  <div className="flex items-center justify-between pt-4 border-t border-stone-200/80">
                    <span className="text-xs font-medium text-[#171614]">
                      Oleh {leadPublication.authorName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setActivePublication(leadPublication)}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#114CB6] hover:text-[#0C3A8F] transition-colors whitespace-nowrap shrink-0"
                    >
                      Baca Selengkapnya
                      <BookOpen className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>

              {/* Tier 2 & 3: Secondary Features & Archive List */}
              <div className="lg:col-span-5 flex flex-col divide-y divide-stone-200/90 border-t border-b border-stone-200/90">
                {secondaryPublications.length === 0 ? (
                  <div className="py-10 text-sm text-[#5C5852]">
                    Tidak ada terbitan lain dalam kategori ini.
                  </div>
                ) : (
                  secondaryPublications.map((pub) => (
                    <article key={pub.id} className="py-6 first:pt-4 last:pb-4 flex gap-5 items-start">
                      <div className="w-28 h-24 rounded-lg overflow-hidden shrink-0 bg-[#EFECE5] border border-stone-200/80">
                        <ResilientImage
                          src={pub.coverImage}
                          alt={pub.title}
                          className="w-full h-full object-cover"
                          aspectClassName="w-full h-full"
                          fallbackLabel={pub.title}
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5852] mb-1.5">
                          <span className="font-medium text-[#114CB6]">{pub.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{pub.readTimeMinutes} mnt</span>
                        </div>
                        <h3 className="font-serif text-xl font-semibold text-[#171614] leading-snug mb-2 line-clamp-2">
                          {pub.title}
                        </h3>
                        <p className="text-xs text-[#5C5852] line-clamp-2 mb-3 leading-relaxed">
                          {pub.excerpt}
                        </p>
                        <button
                          type="button"
                          onClick={() => setActivePublication(pub)}
                          className="text-xs font-semibold text-[#114CB6] hover:underline whitespace-nowrap"
                        >
                          Baca Esai →
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </div>
          ) : null}
        </section>

        {/* Section 2: Program & Agenda Kolektif */}
        <section id="program" className="max-w-7xl mx-auto px-6 lg:px-10 py-14 border-b border-stone-200">
          <div className="max-w-2xl mb-10">
            <p className="text-xs font-mono uppercase tracking-widest text-[#114CB6] mb-2">
              02. Program & Agenda Kolektif
            </p>
            <h2 className="font-serif text-3xl lg:text-4xl font-semibold text-[#171614] mb-3">
              Pameran, Lokakarya & Salon Dialog
            </h2>
            <p className="text-sm lg:text-base text-[#5C5852] leading-relaxed">
              Rangkaian pertemuan terbuka yang mengundang publik untuk mengalami karya secara langsung bersama para anggota kolektif.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {visiblePrograms.map((prog) => (
              <article
                key={prog.id}
                className="bg-[#FDFCF9] border border-stone-200/90 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#EFECE5]">
                  <ResilientImage
                    src={prog.coverImage}
                    alt={prog.title}
                    className="w-full h-full object-cover"
                    aspectClassName="aspect-[16/10]"
                    fallbackLabel={prog.title}
                  />
                </div>
                <div className="p-7 flex-1 flex flex-col justify-between gap-6">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5852] mb-2.5">
                      <span className="font-semibold text-[#114CB6]">{prog.programType}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {prog.registrationOpen ? 'Pendaftaran Terbuka' : 'Kuota Terpenuhi'}
                      </span>
                    </div>
                    <h3 className="font-serif text-2xl font-semibold text-[#171614] leading-snug mb-3">
                      {prog.title}
                    </h3>
                    <p className="text-sm text-[#5C5852] leading-relaxed mb-5">
                      {prog.summary}
                    </p>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-stone-200/80">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-[#5C5852]">
                      <div className="flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-[#114CB6] shrink-0" aria-hidden="true" />
                        <span>{prog.scheduleLabel}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin className="w-3.5 h-3.5 text-[#114CB6] shrink-0" aria-hidden="true" />
                        <span>{prog.location}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="text-xs font-mono text-[#5C5852]">
                        {prog.capacityLabel || 'Terbuka untuk Umum'}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleProgramInquiry(prog)}
                        className="px-4 py-2 text-xs font-semibold text-[#114CB6] border border-[#114CB6]/40 rounded-lg hover:bg-[#114CB6] hover:text-white transition-colors whitespace-nowrap shrink-0"
                      >
                        Daftar / Tanya Program
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 3: Arsip Karya Kolektif (Museum Accession Grid) */}
        <section id="karya" className="max-w-7xl mx-auto px-6 lg:px-10 py-14 border-b border-stone-200">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-[#114CB6] mb-2">
                03. Arsip Karya Kolektif
              </p>
              <h2 className="font-serif text-3xl lg:text-4xl font-semibold text-[#171614]">
                Katalog Bentuk, Tekstil & Instalasi
              </h2>
            </div>
            <p className="text-sm text-[#5C5852] max-w-md">
              Setiap karya didokumentasikan dengan nomor aksesi resmi kolektif sebagai rekam jejak material dan penciptaan bersama.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {visibleWorks.map((work) => (
              <article
                key={work.id}
                className="bg-[#FDFCF9] border border-stone-200/90 rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFECE5]">
                    <ResilientImage
                      src={work.coverImage}
                      alt={work.title}
                      className="w-full h-full object-cover"
                      aspectClassName="aspect-[4/3]"
                      fallbackLabel={work.title}
                    />
                  </div>
                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2 text-xs font-mono text-[#5C5852] mb-2">
                      <span>{work.accessionCode}</span>
                      <span className="tabular-nums">{work.year}</span>
                    </div>
                    <h3 className="font-serif text-2xl font-semibold text-[#171614] leading-snug mb-1.5">
                      {work.title}
                    </h3>
                    <p className="text-xs font-medium text-[#114CB6] mb-3">
                      {work.creatorName}
                    </p>
                    <p className="text-xs text-[#5C5852] leading-relaxed line-clamp-3">
                      {work.description}
                    </p>
                  </div>
                </div>
                <div className="px-6 py-4 border-t border-stone-200/80 flex items-center justify-between">
                  <span className="text-xs text-[#5C5852] truncate pr-3">{work.medium}</span>
                  <button
                    type="button"
                    onClick={() => setActiveWork(work)}
                    className="text-xs font-semibold text-[#114CB6] hover:underline whitespace-nowrap shrink-0"
                  >
                    Detail Aksesi →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 4: Manifesto & Form Kolaborasi */}
        <section id="tentang" className="max-w-7xl mx-auto px-6 lg:px-10 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            {/* Manifesto Column */}
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-mono uppercase tracking-widest text-[#114CB6]">
                04. Manifesto Kolektif
              </p>
              <h2 className="font-serif text-3xl lg:text-4xl font-semibold text-[#171614] text-balance">
                {settings.manifestoTitle}
              </h2>
              <div className="space-y-4 text-base text-[#5C5852] leading-relaxed whitespace-pre-line max-w-prose">
                {settings.manifestoBody}
              </div>
              <div className="pt-4 border-t border-stone-300/80 flex items-center gap-4">
                <img
                  src={activeLogo}
                  alt="Emblem KAWANTRA"
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 object-contain"
                />
                <div className="text-xs text-[#5C5852] leading-relaxed">
                  <p className="font-semibold text-[#171614]">
                    {settings.brandTitle} — {settings.brandSubtitle}
                  </p>
                  <p>{settings.galleryLocation}</p>
                </div>
              </div>
            </div>

            {/* Collaboration Inquiry Form */}
            <div
              id="kolaborasi"
              className="lg:col-span-6 bg-[#FDFCF9] border border-stone-200/90 rounded-xl p-7 lg:p-9"
            >
              <p className="text-xs font-mono uppercase tracking-widest text-[#114CB6] mb-2">
                Ruang Korespondensi
              </p>
              <h3 className="font-serif text-2xl lg:text-3xl font-semibold text-[#171614] mb-2">
                Ajukan Kolaborasi atau Kunjungan
              </h3>
              <p className="text-sm text-[#5C5852] mb-6">
                Pesan Anda akan langsung masuk ke meja redaksi dan pengelola KAWANTRA di Portal Admin.
              </p>

              {inquirySuccess && (
                <div className="mb-6 p-4 rounded-lg bg-[#EFECE5] border border-[#114CB6]/30 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-[#114CB6] shrink-0 mt-0.5" />
                  <div className="text-sm">
                    <p className="font-semibold text-[#171614]">Pesan Berhasil Terkirim</p>
                    <p className="text-[#5C5852] mt-0.5">
                      Terima kasih telah menghubungi KAWANTRA. Tim kuratorial kami akan meninjau pesan Anda segera.
                    </p>
                  </div>
                </div>
              )}

              {inquiryError && (
                <div className="mb-6 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {inquiryError}
                </div>
              )}

              <form onSubmit={handleInquirySubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="inq-name"
                      className="block text-xs font-semibold text-[#171614] mb-1.5"
                    >
                      Nama Lengkap
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={120}
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Nama Anda atau institusi"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg focus:outline-none focus:border-[#114CB6]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="inq-email"
                      className="block text-xs font-semibold text-[#171614] mb-1.5"
                    >
                      Alamat Email
                    </label>
                    <input
                      id="inq-email"
                      type="email"
                      required
                      maxLength={160}
                      value={senderEmail}
                      onChange={(e) => setSenderEmail(e.target.value)}
                      placeholder="nama@domain.com"
                      className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg focus:outline-none focus:border-[#114CB6]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="inq-topic"
                    className="block text-xs font-semibold text-[#171614] mb-1.5"
                  >
                    Topik Korespondensi
                  </label>
                  <select
                    id="inq-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg focus:outline-none focus:border-[#114CB6]"
                  >
                    <option value="Kolaborasi Karya">Kolaborasi Karya & Residensi</option>
                    <option value="Pendaftaran Program">Pendaftaran Program & Salon</option>
                    <option value="Kunjungan Studio">Jadwal Kunjungan Studio</option>
                    <option value="Kemitraan Media">Kemitraan Publikasi & Media</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="inq-message"
                    className="block text-xs font-semibold text-[#171614] mb-1.5"
                  >
                    Pesan atau Proposal Singkat
                  </label>
                  <textarea
                    id="inq-message"
                    required
                    minLength={10}
                    maxLength={2000}
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ceritakan gagasan, rencana kunjungan, atau pertanyaan Anda..."
                    className="w-full px-3.5 py-2.5 text-sm bg-[#F7F6F2] border border-stone-300 rounded-lg focus:outline-none focus:border-[#114CB6]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingInquiry}
                  className="w-full sm:w-auto px-6 py-2.5 text-sm font-semibold text-white bg-[#114CB6] rounded-lg hover:bg-[#0C3A8F] disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  {submittingInquiry ? 'Mengirim Pesan...' : 'Kirim Pesan Kolaborasi'}
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-stone-300/80 bg-[#EFECE5]/60">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-3.5">
            <img
              src={activeLogo}
              alt="Logo KAWANTRA"
              referrerPolicy="no-referrer"
              className="w-9 h-9 object-contain"
            />
            <div>
              <p className="font-serif text-lg font-bold text-[#114CB6]">
                {settings.brandTitle} — {settings.brandSubtitle}
              </p>
              <p className="text-xs text-[#5C5852]">
                © {new Date().getFullYear()} KAWANTRA Kolektif Budaya. {settings.galleryLocation}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#5C5852]">
            <a href="#publikasi" className="hover:text-[#114CB6] transition-colors">
              Publikasi
            </a>
            <a href="#program" className="hover:text-[#114CB6] transition-colors">
              Program
            </a>
            <a href="#karya" className="hover:text-[#114CB6] transition-colors">
              Arsip Karya
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="text-[#114CB6] font-semibold hover:underline"
            >
              Portal Pengelola (Admin)
            </button>
          </div>
        </div>
      </footer>

      {/* Publication Reader Modal */}
      {activePublication && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reader-title"
        >
          <div className="bg-[#FDFCF9] border border-stone-200 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-[#FDFCF9]/95 backdrop-blur-sm border-b border-stone-200 px-6 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-xs text-[#5C5852] truncate">
                <span className="font-semibold text-[#114CB6]">
                  {activePublication.category}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activePublication.publishedDateLabel || 'KAWANTRA Journal'}</span>
              </div>
              <button
                type="button"
                onClick={() => setActivePublication(null)}
                aria-label="Tutup pembaca artikel"
                className="p-2 text-[#5C5852] hover:text-[#171614] rounded-lg hover:bg-stone-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-10">
              <h2
                id="reader-title"
                className="font-serif text-3xl sm:text-4xl font-semibold text-[#171614] leading-tight mb-4 text-balance"
              >
                {activePublication.title}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C5852] pb-6 mb-6 border-b border-stone-200">
                <span className="font-medium text-[#171614]">
                  Oleh {activePublication.authorName}
                </span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">
                  {activePublication.readTimeMinutes} menit baca
                </span>
              </div>

              <div className="aspect-[16/9] w-full rounded-lg overflow-hidden bg-[#EFECE5] mb-8">
                <ResilientImage
                  src={activePublication.coverImage}
                  alt={activePublication.title}
                  className="w-full h-full object-cover"
                  aspectClassName="aspect-[16/9]"
                  fallbackLabel={activePublication.title}
                />
              </div>

              <div className="max-w-2xl mx-auto space-y-5 text-base text-[#171614] leading-[1.8]">
                {activePublication.body.split('\n\n').map((para, idx) => (
                  <p
                    key={idx}
                    className={
                      idx === 0
                        ? 'first-letter:text-5xl first-letter:font-serif first-letter:font-bold first-letter:text-[#114CB6] first-letter:float-left first-letter:mr-3 first-letter:mt-1'
                        : ''
                    }
                  >
                    {para}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Museum Accession Work Detail Modal */}
      {activeWork && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="work-modal-title"
        >
          <div className="bg-[#FDFCF9] border border-stone-200 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="sticky top-0 bg-[#FDFCF9]/95 backdrop-blur-sm border-b border-stone-200 px-6 py-4 flex items-center justify-between">
              <span className="text-xs font-mono text-[#114CB6]">
                {activeWork.accessionCode}
              </span>
              <button
                type="button"
                onClick={() => setActiveWork(null)}
                aria-label="Tutup detail karya"
                className="p-2 text-[#5C5852] hover:text-[#171614] rounded-lg hover:bg-stone-200/60 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
              <div className="md:col-span-6 aspect-[4/3] rounded-lg overflow-hidden bg-[#EFECE5] border border-stone-200">
                <ResilientImage
                  src={activeWork.coverImage}
                  alt={activeWork.title}
                  className="w-full h-full object-cover"
                  aspectClassName="aspect-[4/3]"
                  fallbackLabel={activeWork.title}
                />
              </div>
              <div className="md:col-span-6 space-y-5">
                <h2
                  id="work-modal-title"
                  className="font-serif text-3xl font-semibold text-[#171614] leading-tight"
                >
                  {activeWork.title}
                </h2>
                <p className="text-sm text-[#5C5852] leading-relaxed">
                  {activeWork.description}
                </p>
                <dl className="border-t border-stone-200 divide-y divide-stone-200 text-xs">
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C5852]">Nomor Aksesi</dt>
                    <dd className="font-mono text-[#171614]">{activeWork.accessionCode}</dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C5852]">Perupa / Kolektif</dt>
                    <dd className="font-medium text-[#171614] text-right">
                      {activeWork.creatorName}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C5852]">Medium</dt>
                    <dd className="font-medium text-[#171614] text-right">
                      {activeWork.medium}
                    </dd>
                  </div>
                  <div className="py-2.5 flex justify-between gap-4">
                    <dt className="text-[#5C5852]">Tahun</dt>
                    <dd className="font-mono tabular-nums text-[#171614]">
                      {activeWork.year}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

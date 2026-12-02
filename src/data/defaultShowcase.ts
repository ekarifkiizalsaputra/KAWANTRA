import type { ProgramItem, PublicationItem, SiteSettings, WorkItem } from '../types/kawantra';

export const HERO_PAVILION_IMAGE = '/src/assets/images/hero_collective_pavilion_1796198798575.jpg';
export const JOURNAL_INDIGO_IMAGE = '/src/assets/images/journal_indigo_craft_1796198797789.jpg';
export const EXHIBITION_AURA_IMAGE = '/src/assets/images/exhibition_aura_space_1796198798544.jpg';
export const PROGRAM_FORUM_IMAGE = '/src/assets/images/program_dialogue_forum_1796198797949.jpg';
export const KAWANTRA_LOGO_IMAGE = '/assets/aistudio/image_28b15aec.png';

export const AVAILABLE_ASSET_OPTIONS = [
  { label: 'Paviliun Kolektif (Hero 16:9)', value: HERO_PAVILION_IMAGE },
  { label: 'Kriya Indigo & Linen (4:3)', value: JOURNAL_INDIGO_IMAGE },
  { label: 'Ruang Pameran Aura Biru (4:3)', value: EXHIBITION_AURA_IMAGE },
  { label: 'Forum Dialog Kolektif (4:3)', value: PROGRAM_FORUM_IMAGE },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandTitle: 'KAWANTRA',
  brandSubtitle: 'The Collective Aura',
  logoUrl: KAWANTRA_LOGO_IMAGE,
  heroEyebrow: 'Kolektif Budaya, Riset Kriya & Publikasi Kontemporer',
  heroHeadline: 'Merawat gagasan bersama dalam ruang karya dan arsip hidup.',
  heroDescription:
    'KAWANTRA — The Collective Aura mempertemukan perupa, peneliti material, penulis, dan publik dalam sebuah ekosistem publikasi kuratorial serta ruang dialog lintas disiplin.',
  manifestoTitle: 'Tentang KAWANTRA — The Collective Aura',
  manifestoBody:
    'Berakar pada ingatan ornamentasi Nusantara dan kepekaan desain kontemporer, KAWANTRA hadir sebagai wadah kolektif tempat pengetahuan kriya, wacana visual, dan praktik sosial didokumentasikan secara terbuka.\n\nSetiap terbitan, pameran, dan lokakarya kami dirancang untuk menjaga dialog yang jujur antara tradisi material dan kemungkinan masa depan—menjadikan karya bukan sekadar objek pajang, melainkan resonansi kolektif.',
  galleryHours: 'Selasa – Minggu, 10:00 – 18:00 WIB',
  galleryLocation: 'Paviliun Kemang Selatan VIII, Jakarta',
  contactEmail: 'halo@kawantra.org',
};

export const DEFAULT_PUBLICATIONS: PublicationItem[] = [
  {
    id: 'pub-resonansi-biru-indigo',
    title: 'Resonansi Biru Kobalt: Membaca Ulang Simetri Ornamen dalam Ruang Kontemporer',
    slug: 'resonansi-biru-indigo-simetri-ornamen',
    category: 'Esai Kuratorial',
    excerpt:
      'Menelusuri bagaimana motif flora dan mandala pesisir berevolusi menjadi bahasa visual arsitektur, tekstil, dan identitas kolektif hari ini.',
    body: `Dalam praktik seni dan desain Nusantara, ornamen tidak pernah hadir sebagai tempelan semata. Ia bekerja sebagai catatan kosmologi, penanda keterikatan komunitas, sekaligus arsip pengetahuan material yang diwariskan lintas generasi.\n\nMelalui residensi riset musim ini di KAWANTRA, enam perupa dan perancang tekstil meneliti pigmen indigo alami serta teknik ukir relief untuk melahirkan seri karya berpalet biru kobalt. Alih-alih menyalin pola lama secara harfiah, kolaborasi ini mengurai ritme simetri dan kelengkungan organik menjadi komposisi ruang yang tenang dan meditatif.\n\nPertemuan antara linen mentah, keramik glasir biru tua, dan cahaya alami paviliun menunjukkan bahwa tradisi tetap bernapas ketika diberi ruang dialog yang setara dengan eksperimen masa kini.`,
    coverImage: JOURNAL_INDIGO_IMAGE,
    authorName: 'Nadia Pramesti',
    authorId: 'system-seed',
    readTimeMinutes: 6,
    featured: true,
    status: 'published',
    publishedDateLabel: 'November 2026',
    isFallback: true,
  },
  {
    id: 'pub-arsitektur-hening-paviliun',
    title: 'Paviliun Cahaya dan Bayangan: Catatan Pembangunan Ruang Pamer Kolektif',
    slug: 'paviliun-cahaya-dan-bayangan',
    category: 'Arsip Budaya',
    excerpt:
      'Bagaimana kisi-kisi kayu jati dan dinding batu kapur hangat menciptakan ritme pencahayaan alami tanpa bergantung pada tata lampu artifisial berlebih.',
    body: `Merancang ruang pamer untuk kolektif lintas disiplin menuntut kerendahan hati arsitektural. Ruang tidak boleh berteriak lebih keras daripada karya yang menghuninya.\n\nDengan memadukan bukaan kaca tinggi di sisi taman dan kisi-kisi kayu berpola geometris di sisi timur, Paviliun KAWANTRA memanfaatkan pergerakan matahari sebagai kurator kedua. Setiap jam menghadirkan bayangan yang berbeda di atas lantai semen poles dan dinding batu kapur, memberi kehidupan baru bagi instalasi tekstil dan patung keramik.`,
    coverImage: HERO_PAVILION_IMAGE,
    authorName: 'Raka Wiratama',
    authorId: 'system-seed',
    readTimeMinutes: 5,
    featured: false,
    status: 'published',
    publishedDateLabel: 'Oktober 2026',
    isFallback: true,
  },
  {
    id: 'pub-dialog-lintas-medium',
    title: 'Dari Meja Kayu ke Publik: Mengapa Kolektif Membutuhkan Jurnal Terbuka',
    slug: 'dari-meja-kayu-ke-publik',
    category: 'Karya & Proses',
    excerpt:
      'Refleksi atas pentingnya dokumentasi proses kreatif, kritik yang hangat, dan keterbukaan arsip bagi generasi perupa muda.',
    body: `Banyak eksperimen seni penting berhenti di balik pintu studio karena tidak pernah dituliskan. Di KAWANTRA, setiap lokakarya selalu diiringi catatan proses yang dapat dibaca kembali oleh publik luas.\n\nDengan mempublikasikan sketsa pemikiran, kegagalan material, hingga temuan kuratorial secara berkala, kami membangun jembatan pengetahuan agar audiens tidak hanya melihat hasil akhir, melainkan turut memahami napas panjang di balik setiap karya.`,
    coverImage: PROGRAM_FORUM_IMAGE,
    authorName: 'Sari Kusumawardhani',
    authorId: 'system-seed',
    readTimeMinutes: 4,
    featured: false,
    status: 'published',
    publishedDateLabel: 'September 2026',
    isFallback: true,
  },
];

export const DEFAULT_PROGRAMS: ProgramItem[] = [
  {
    id: 'prog-pameran-aura-biru',
    title: 'Pameran Tunggal Kolektif: Spektrum Aura & Relief Biru',
    programType: 'Pameran',
    scheduleLabel: '12 Des 2026 – 24 Jan 2027',
    location: 'Galeri Utama Paviliun KAWANTRA',
    summary:
      'Instalasi gantung keramik berpigmen biru kobalt dan panel relief dinding alabaster hasil kolaborasi tujuh anggota kolektif KAWANTRA.',
    coverImage: EXHIBITION_AURA_IMAGE,
    capacityLabel: 'Terbuka untuk Kunjungan Harian',
    registrationOpen: true,
    status: 'published',
    authorId: 'system-seed',
    isFallback: true,
  },
  {
    id: 'prog-salon-dialog-kriya',
    title: 'Salon Dialog Kolektif: Ekologi Pewarna Alami & Desain Publik',
    programType: 'Dialog Kolektif',
    scheduleLabel: 'Sabtu, 19 Des 2026 · 15:00 WIB',
    location: 'Ruang Pustaka Studio KAWANTRA',
    summary:
      'Diskusi meja bundar bersama peneliti tekstil dan arsitek lanskap membahas ketahanan material lokal dalam proyek ruang publik.',
    coverImage: PROGRAM_FORUM_IMAGE,
    capacityLabel: '24 Kursi Tersedia',
    registrationOpen: true,
    status: 'published',
    authorId: 'system-seed',
    isFallback: true,
  },
];

export const DEFAULT_WORKS: WorkItem[] = [
  {
    id: 'work-mandala-gelombang',
    title: 'Mandala Gelombang I (Seri Kolektif Aura)',
    creatorName: 'Studio Kriya KAWANTRA',
    medium: 'Pigmen indigo alami di atas linen tenun tangan',
    year: '2026',
    accessionCode: 'ACC. 2026.01.04',
    description:
      'Panel tekstil vertikal berukuran 180 × 110 cm yang memadukan motif kelopak teratai dan sulur gelombang dengan pencelupan indigo bertingkat.',
    coverImage: JOURNAL_INDIGO_IMAGE,
    status: 'published',
    authorId: 'system-seed',
    isFallback: true,
  },
  {
    id: 'work-suspensi-kobalt',
    title: 'Suspensi Kobalt dalam Ruang Hening',
    creatorName: 'Aryo Seno & Kolektif Bentuk',
    medium: 'Keramik stoneware bertekstur dengan glasir ultramarin',
    year: '2026',
    accessionCode: 'ACC. 2026.02.11',
    description:
      'Sebelas bentuk biomorfik yang digantung seimbang dengan kawat baja tipis untuk menciptakan dialog bayangan di dinding galeri.',
    coverImage: EXHIBITION_AURA_IMAGE,
    status: 'published',
    authorId: 'system-seed',
    isFallback: true,
  },
];

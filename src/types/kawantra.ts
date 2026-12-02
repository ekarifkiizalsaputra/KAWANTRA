export type ContentStatus = 'draft' | 'published' | 'archived';
export type InquiryStatus = 'new' | 'reviewed' | 'resolved';
export type AdminRole = 'super_admin' | 'editor';

export interface PublicationItem {
  id: string;
  title: string;
  slug: string;
  category: string;
  excerpt: string;
  body: string;
  coverImage: string;
  authorName: string;
  authorId: string;
  readTimeMinutes: number;
  featured: boolean;
  status: ContentStatus;
  publishedDateLabel: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isFallback?: boolean;
}

export interface ProgramItem {
  id: string;
  title: string;
  programType: string;
  scheduleLabel: string;
  location: string;
  summary: string;
  coverImage: string;
  capacityLabel: string;
  registrationOpen: boolean;
  status: ContentStatus;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isFallback?: boolean;
}

export interface WorkItem {
  id: string;
  title: string;
  creatorName: string;
  medium: string;
  year: string;
  accessionCode: string;
  description: string;
  coverImage: string;
  status: ContentStatus;
  authorId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isFallback?: boolean;
}

export interface SiteSettings {
  brandTitle: string;
  brandSubtitle: string;
  logoUrl?: string;
  heroEyebrow: string;
  heroHeadline: string;
  heroDescription: string;
  manifestoTitle: string;
  manifestoBody: string;
  galleryHours: string;
  galleryLocation: string;
  contactEmail: string;
  updatedBy?: string;
  updatedAt?: unknown;
}

export interface InquiryItem {
  id: string;
  senderName: string;
  senderEmail: string;
  topic: string;
  message: string;
  status: InquiryStatus;
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdminUserItem {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  addedBy: string;
  createdAt?: unknown;
}

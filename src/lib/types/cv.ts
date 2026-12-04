// Types for CV data structure
export interface PersonalInfo {
  firstName: string;
  lastName: string;
  position: string;
  country: string;
  city: string;
  phone: string;
  email: string;
  linkedin?: string;
  telegram?: string;
  website?: string;
}

export interface WorkExperience {
  id: string;
  company: string;
  companyDescription: string;
  position: string;
  startDate: string;
  endDate: string;
  location?: string;
  isCurrent?: boolean;
  achievements: string[];
}

export interface Education {
  id: string;
  specialization: string;
  university: string;
  startDate: string;
  endDate: string;
  location?: string;
  isCurrent?: boolean;
}

export interface Certificate {
  id: string;
  name: string;
  issuer: string;
  date: string;
  url?: string;
}

export interface Language {
  id: string;
  description: string;
}

export interface Skills {
  description: string;
}

export interface CVData {
  personalInfo: PersonalInfo;
  summary: string;
  workExperience: WorkExperience[];
  education: Education[];
  skills: Skills;
  certificates: Certificate[];
  languages: Language[];
}


// Unsaved "Add new …" forms, persisted so they survive reloads and tab switches
export type WorkExperienceDraft = Required<Omit<WorkExperience, 'id'>>;
export type EducationDraft = Required<Omit<Education, 'id'>>;
export type CertificateDraft = Required<Omit<Certificate, 'id'>>;

export interface Drafts {
  workExperience: WorkExperienceDraft;
  education: EducationDraft;
  certificate: CertificateDraft;
}

export interface CoverLetter {
  companyName: string;
  jobTitle: string;
  recipientName: string;
  greeting: string;
  body: string;
  closing: string;
}

/** Which document the editor and preview are showing. */
export type DocumentKind = 'cv' | 'letter';

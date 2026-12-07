import type { Certificate, CoverLetter, CVData, Education, Language, WorkExperience } from './types/cv';
import { PRESENT, toMonthValue } from './cv-format';
import { generateId } from './utils';
import { isFontId, type FontId } from './fonts';
import { isTemplateId, type TemplateId } from './templates';

const APP_ID = 'cv-creator';
const FILE_VERSION = 1;
export const MAX_IMPORT_BYTES = 1024 * 1024;

export interface CVFile {
  app: typeof APP_ID;
  version: number;
  exportedAt: string;
  template?: TemplateId;
  font?: FontId;
  data: CVData;
  coverLetter?: CoverLetter;
}

export interface ParsedCVFile {
  data: CVData;
  template?: TemplateId;
  font?: FontId;
  /** Absent in files exported before cover letters existed. */
  coverLetter?: CoverLetter;
}

interface SerializeOptions {
  template?: TemplateId;
  font?: FontId;
  coverLetter?: CoverLetter;
  now?: Date;
}

export function serializeCV(data: CVData, { template, font, coverLetter, now = new Date() }: SerializeOptions = {}): string {
  const file: CVFile = { app: APP_ID, version: FILE_VERSION, exportedAt: now.toISOString(), template, font, data, coverLetter };
  return JSON.stringify(file, null, 2);
}

export class CVImportError extends Error {}

type Obj = Record<string, unknown>;

const isObject = (value: unknown): value is Obj =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const str = (value: unknown): string => (typeof value === 'string' ? value : '');
const list = (value: unknown): Obj[] => (Array.isArray(value) ? value.filter(isObject) : []);
const id = (value: unknown): string => str(value) || generateId();
const month = (value: unknown): string => toMonthValue(str(value));

/**
 * Parses an exported file (or a bare CVData object) and normalizes it:
 * unknown fields are dropped, missing ones get empty defaults, ids are generated.
 * Throws CVImportError with a user-facing message when the file isn't a CV.
 */
export function parseCVFile(text: string): ParsedCVFile {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new CVImportError('The file is not valid JSON.');
  }

  const raw = isObject(json) && isObject(json.data) ? json.data : json;
  if (!isObject(raw) || !isObject(raw.personalInfo)) {
    throw new CVImportError("This file doesn't look like a CV exported from CV Creator.");
  }

  if (isObject(json) && typeof json.version === 'number' && json.version > FILE_VERSION) {
    throw new CVImportError('This file was created by a newer version of CV Creator.');
  }

  const template = isObject(json) && isTemplateId(json.template) ? json.template : undefined;
  const font = isObject(json) && isFontId(json.font) ? json.font : undefined;
  const coverLetter = isObject(json) && isObject(json.coverLetter) ? normalizeCoverLetter(json.coverLetter) : undefined;
  return { data: normalizeCV(raw, raw.personalInfo), template, font, coverLetter };
}

function normalizeCoverLetter(l: Obj): CoverLetter {
  return {
    companyName: str(l.companyName),
    jobTitle: str(l.jobTitle),
    recipientName: str(l.recipientName),
    greeting: str(l.greeting),
    body: str(l.body),
    closing: str(l.closing),
  };
}

function normalizeCV(raw: Obj, p: Obj): CVData {
  const skills = isObject(raw.skills) ? raw.skills : {};

  return {
    personalInfo: {
      firstName: str(p.firstName),
      lastName: str(p.lastName),
      position: str(p.position),
      country: str(p.country),
      city: str(p.city),
      phone: str(p.phone),
      email: str(p.email),
      linkedin: str(p.linkedin),
      telegram: str(p.telegram),
      website: str(p.website),
    },
    summary: str(raw.summary),
    workExperience: list(raw.workExperience).map(
      (w): WorkExperience => ({
        id: id(w.id),
        company: str(w.company),
        companyDescription: str(w.companyDescription),
        position: str(w.position),
        startDate: month(w.startDate),
        endDate: month(w.endDate),
        location: str(w.location),
        isCurrent: w.endDate === PRESENT,
        achievements: Array.isArray(w.achievements) ? w.achievements.filter((a): a is string => typeof a === 'string') : [],
      }),
    ),
    education: list(raw.education).map(
      (e): Education => ({
        id: id(e.id),
        specialization: str(e.specialization),
        university: str(e.university),
        startDate: month(e.startDate),
        endDate: month(e.endDate),
        location: str(e.location),
        isCurrent: e.endDate === PRESENT,
      }),
    ),
    skills: { description: str(skills.description) },
    certificates: list(raw.certificates).map(
      (c): Certificate => ({
        id: id(c.id),
        name: str(c.name),
        issuer: str(c.issuer),
        date: month(c.date),
        url: str(c.url),
      }),
    ),
    languages: list(raw.languages).map((l): Language => ({ id: id(l.id), description: str(l.description) })),
  };
}

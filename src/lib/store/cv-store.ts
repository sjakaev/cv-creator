import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { CoverLetter, CVData, DocumentKind, Drafts, PersonalInfo, WorkExperience, Education, Certificate, Language } from '../types/cv';
import { PRESENT, toMonthValue } from '../cv-format';
import { generateId } from '../utils';
import { DEFAULT_FONT, isFontId, type FontId } from '../fonts';
import { DEFAULT_TEMPLATE, isTemplateId, type TemplateId } from '../templates';
import { getRemoteDocumentId } from '../remote-document';

// Sample CV shown on first visit and after reset
export const defaultCVData: CVData = {
  personalInfo: {
    firstName: 'John',
    lastName: 'Smith',
    position: 'Senior Software Engineer',
    country: 'United States',
    city: 'San Francisco',
    phone: '+1 234 567 8901',
    email: 'john.smith@example.com',
    linkedin: 'johnsmith-dev',
    telegram: 'johnsmith',
    website: 'johnsmith.dev'
  },
  summary: 'Experienced software engineer with over 8 years of expertise in developing scalable applications. Proficient in JavaScript, TypeScript, and React ecosystem. Passionate about building high-quality software solutions that solve real-world problems.',
  workExperience: [
    {
      id: "sample1",
      company: "Tech Solutions Inc.",
      companyDescription: "Leading software development company specializing in enterprise solutions.",
      position: "Senior Frontend Developer",
      startDate: "2020-03",
      endDate: PRESENT,
      isCurrent: true,
      location: "San Francisco, CA",
      achievements: [
        "Led a team of 5 developers to redesign the company's flagship product, resulting in 30% increase in user engagement.",
        "Implemented CI/CD pipelines that reduced deployment time by 40%.",
        "Optimized application performance, reducing load time by 50%."
      ]
    },
    {
      id: "sample2",
      company: "WebApp Studios",
      companyDescription: "Digital agency creating web and mobile applications.",
      position: "Frontend Developer",
      startDate: "2017-06",
      endDate: "2020-02",
      location: "Boston, MA",
      achievements: [
        "Developed responsive web applications using React and Redux.",
        "Collaborated with designers to implement pixel-perfect UI components.",
        "Maintained and improved existing codebase, resolving critical bugs."
      ]
    }
  ],
  education: [
    {
      id: "edu1",
      university: "Massachusetts Institute of Technology",
      specialization: "Master of Science in Computer Science",
      startDate: "2015-09",
      endDate: "2017-05",
      location: "Cambridge, MA"
    },
    {
      id: "edu2",
      university: "University of California, Berkeley",
      specialization: "Bachelor of Science in Computer Science",
      startDate: "2011-09",
      endDate: "2015-05",
      location: "Berkeley, CA"
    }
  ],
  skills: {
    description: "**Languages:** JavaScript, TypeScript, Python, Java, HTML/CSS\n**Frameworks & libraries:** React, Next.js, Node.js, Express, Redux\n**Tools:** Git, GitHub Actions, Docker, AWS, CI/CD"
  },
  certificates: [
    {
      id: "cert1",
      name: "AWS Certified Solutions Architect",
      issuer: "Amazon Web Services",
      date: "2022-01",
      url: "https://example.com/certificate"
    },
    {
      id: "cert2",
      name: "Professional React Developer",
      issuer: "React Academy",
      date: "2020-06",
      url: "https://example.com/certificate"
    }
  ],
  languages: [
    {
      id: "lang1",
      description: "English: C1 (advanced)\nGerman: A2 (pre-intermediate)\nSpanish: B1 (intermediate)"
    }
  ]
};

// Sample cover letter shown on first visit and after reset
export const defaultCoverLetter: CoverLetter = {
  companyName: 'Acme Corp',
  jobTitle: 'Senior Frontend Engineer',
  recipientName: 'Jane Doe',
  greeting: 'Dear Ms. Doe,',
  body: "I'm excited to apply for the Senior Frontend Engineer role at Acme Corp. Over the past 8 years I've built and scaled React applications used by hundreds of thousands of people, and I'd love to bring that experience to your product team.\n\nAt Tech Solutions Inc., I led a team of five engineers through a redesign of our flagship product that **increased user engagement by 30%**, and introduced CI/CD pipelines that cut deployment time by 40%. I care about fast, accessible interfaces and about the developer experience behind them.\n\nI'd welcome the chance to discuss how I can help Acme Corp ship faster and with confidence. Thank you for your time and consideration.",
  closing: 'Sincerely,',
};

export const emptyCoverLetter: CoverLetter = {
  companyName: '',
  jobTitle: '',
  recipientName: '',
  greeting: '',
  body: '',
  closing: '',
};

export const emptyDrafts: Drafts = {
  workExperience: {
    company: '',
    companyDescription: '',
    position: '',
    startDate: '',
    endDate: '',
    location: '',
    isCurrent: false,
    achievements: [''],
  },
  education: { specialization: '', university: '', startDate: '', endDate: '', location: '', isCurrent: false },
  certificate: { name: '', issuer: '', date: '', url: '' },
};

type DatedItem = { startDate?: string; endDate?: string; date?: string };

const fixDates = <T extends DatedItem>(item: T): T => ({
  ...item,
  ...(item.startDate !== undefined && { startDate: toMonthValue(item.startDate) }),
  ...(item.endDate !== undefined && { endDate: toMonthValue(item.endDate) }),
  ...(item.date !== undefined && { date: toMonthValue(item.date) }),
});

/** Upgrades data saved in localStorage by older app versions. */
export function migrateCVState(persisted: unknown, version: number) {
  const state = persisted as { data?: CVData; template?: unknown; font?: unknown };
  // v0 stored sample dates as YYYY-MM-DD, which <input type="month"> can't display.
  if (version < 1 && state?.data) {
    state.data = {
      ...defaultCVData,
      ...state.data,
      workExperience: (state.data.workExperience ?? []).map(fixDates),
      education: (state.data.education ?? []).map(fixDates),
      certificates: (state.data.certificates ?? []).map(fixDates),
    };
  }
  // v2 removed the "minimal" template; fall back to the default for any unknown id.
  if (version < 2 && state && state.template !== undefined && !isTemplateId(state.template)) {
    state.template = DEFAULT_TEMPLATE;
  }
  // v3 removed a font that had to be connected from the user's computer.
  if (version < 3 && state && state.font !== undefined && !isFontId(state.font)) state.font = DEFAULT_FONT;
  return state as { data: CVData; template?: TemplateId; font?: FontId };
}

export type EntryList = 'workExperience' | 'education' | 'certificates';

interface CVStore {
  data: CVData;
  drafts: Drafts;
  template: TemplateId;
  font: FontId;
  coverLetter: CoverLetter;
  documentKind: DocumentKind;

  setTemplate: (template: TemplateId) => void;
  setFont: (font: FontId) => void;
  updateCoverLetter: (letter: Partial<CoverLetter>) => void;
  setDocumentKind: (kind: DocumentKind) => void;

  // Draft actions ("Add new …" forms)
  setDraft: <K extends keyof Drafts>(key: K, draft: Drafts[K]) => void;
  resetDraft: (key: keyof Drafts) => void;

  // Replace the whole CV (JSON import); keeps the current template / letter / font unless the file has them
  importCV: (data: CVData, template?: TemplateId, coverLetter?: CoverLetter, font?: FontId) => void;

  // Move an entry one place up (-1) or down (1) in its list
  moveEntry: (list: EntryList, id: string, step: -1 | 1) => void;

  // Personal Info actions
  updatePersonalInfo: (info: Partial<PersonalInfo>) => void;

  // Summary actions
  updateSummary: (summary: string) => void;

  // Work Experience actions
  addWorkExperience: (experience: Omit<WorkExperience, 'id'>) => void;
  updateWorkExperience: (id: string, experience: Partial<WorkExperience>) => void;
  removeWorkExperience: (id: string) => void;
  addAchievement: (experienceId: string, achievement: string) => void;
  updateAchievement: (experienceId: string, index: number, achievement: string) => void;
  removeAchievement: (experienceId: string, index: number) => void;

  // Education actions
  addEducation: (education: Omit<Education, 'id'>) => void;
  updateEducation: (id: string, education: Partial<Education>) => void;
  removeEducation: (id: string) => void;

  // Skills actions
  updateSkills: (description: string) => void;

  // Certificate actions
  addCertificate: (certificate: Omit<Certificate, 'id'>) => void;
  updateCertificate: (id: string, certificate: Partial<Certificate>) => void;
  removeCertificate: (id: string) => void;

  // Language actions
  addLanguage: (language: Omit<Language, 'id'>) => void;
  updateLanguage: (id: string, language: Partial<Language>) => void;
  removeLanguage: (id: string) => void;

  // Reset action
  resetCV: () => void;
}

// A remote document is saved by its host application, never to this browser.
const noopStorage: StateStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };

// Create the store
export const useCVStore = create<CVStore>()(
  persist(
    (set) => ({
      data: defaultCVData,
      drafts: emptyDrafts,
      template: DEFAULT_TEMPLATE,
      font: DEFAULT_FONT,
      coverLetter: defaultCoverLetter,
      documentKind: 'cv',

      setTemplate: (template) => set(() => ({ template })),

      setFont: (font) => set(() => ({ font })),

      updateCoverLetter: (letter) => set((state) => ({
        coverLetter: { ...state.coverLetter, ...letter }
      })),

      setDocumentKind: (documentKind) => set(() => ({ documentKind })),

      setDraft: (key, draft) => set((state) => ({
        drafts: { ...state.drafts, [key]: draft }
      })),

      resetDraft: (key) => set((state) => ({
        drafts: { ...state.drafts, [key]: emptyDrafts[key] }
      })),

      importCV: (data, template, coverLetter, font) => set((state) => ({
        data,
        drafts: emptyDrafts,
        template: template ?? state.template,
        font: font ?? state.font,
        coverLetter: coverLetter ?? state.coverLetter
      })),

      moveEntry: (list, id, step) => set((state) => {
        const entries: { id: string }[] = [...state.data[list]];
        const from = entries.findIndex((entry) => entry.id === id);
        const to = from + step;
        if (from === -1 || to < 0 || to >= entries.length) return state;
        [entries[from], entries[to]] = [entries[to], entries[from]];
        return { data: { ...state.data, [list]: entries } };
      }),

      // Personal Info actions
      updatePersonalInfo: (info) => set((state) => ({
        data: {
          ...state.data,
          personalInfo: {
            ...state.data.personalInfo,
            ...info
          }
        }
      })),

      // Summary actions
      updateSummary: (summary) => set((state) => ({
        data: {
          ...state.data,
          summary
        }
      })),

      // Work Experience actions
      addWorkExperience: (experience) => set((state) => ({
        data: {
          ...state.data,
          workExperience: [
            ...state.data.workExperience,
            {
              ...experience,
              id: generateId(),
              achievements: experience.achievements || []
            }
          ]
        }
      })),

      updateWorkExperience: (id, experience) => set((state) => ({
        data: {
          ...state.data,
          workExperience: state.data.workExperience.map((item) =>
            item.id === id ? { ...item, ...experience } : item
          )
        }
      })),

      removeWorkExperience: (id) => set((state) => ({
        data: {
          ...state.data,
          workExperience: state.data.workExperience.filter((item) => item.id !== id)
        }
      })),

      addAchievement: (experienceId, achievement) => set((state) => ({
        data: {
          ...state.data,
          workExperience: state.data.workExperience.map((item) =>
            item.id === experienceId
              ? { ...item, achievements: [...item.achievements, achievement] }
              : item
          )
        }
      })),

      updateAchievement: (experienceId, index, achievement) => set((state) => ({
        data: {
          ...state.data,
          workExperience: state.data.workExperience.map((item) =>
            item.id === experienceId
              ? {
                  ...item,
                  achievements: item.achievements.map((a, i) =>
                    i === index ? achievement : a
                  )
                }
              : item
          )
        }
      })),

      removeAchievement: (experienceId, index) => set((state) => ({
        data: {
          ...state.data,
          workExperience: state.data.workExperience.map((item) =>
            item.id === experienceId
              ? {
                  ...item,
                  achievements: item.achievements.filter((_, i) => i !== index)
                }
              : item
          )
        }
      })),

      // Education actions
      addEducation: (education) => set((state) => ({
        data: {
          ...state.data,
          education: [
            ...state.data.education,
            {
              ...education,
              id: generateId()
            }
          ]
        }
      })),

      updateEducation: (id, education) => set((state) => ({
        data: {
          ...state.data,
          education: state.data.education.map((item) =>
            item.id === id ? { ...item, ...education } : item
          )
        }
      })),

      removeEducation: (id) => set((state) => ({
        data: {
          ...state.data,
          education: state.data.education.filter((item) => item.id !== id)
        }
      })),

      // Skills actions
      updateSkills: (description) => set((state) => ({
        data: {
          ...state.data,
          skills: {
            description
          }
        }
      })),

      // Certificate actions
      addCertificate: (certificate) => set((state) => ({
        data: {
          ...state.data,
          certificates: [
            ...state.data.certificates,
            {
              ...certificate,
              id: generateId()
            }
          ]
        }
      })),

      updateCertificate: (id, certificate) => set((state) => ({
        data: {
          ...state.data,
          certificates: state.data.certificates.map((item) =>
            item.id === id ? { ...item, ...certificate } : item
          )
        }
      })),

      removeCertificate: (id) => set((state) => ({
        data: {
          ...state.data,
          certificates: state.data.certificates.filter((item) => item.id !== id)
        }
      })),

      // Language actions
      addLanguage: (language) => set((state) => ({
        data: {
          ...state.data,
          languages: [
            ...state.data.languages,
            {
              ...language,
              id: generateId()
            }
          ]
        }
      })),

      updateLanguage: (id, language) => set((state) => ({
        data: {
          ...state.data,
          languages: state.data.languages.map((item) =>
            item.id === id ? { ...item, ...language } : item
          )
        }
      })),

      removeLanguage: (id) => set((state) => ({
        data: {
          ...state.data,
          languages: state.data.languages.filter((item) => item.id !== id)
        }
      })),

      // Reset action
      resetCV: () => set(() => ({
        data: defaultCVData,
        drafts: emptyDrafts,
        coverLetter: defaultCoverLetter
      })),
    }),
    {
      name: 'cv-storage',
      version: 3,
      partialize: (state) => ({
        data: state.data,
        drafts: state.drafts,
        template: state.template,
        font: state.font,
        coverLetter: state.coverLetter,
        documentKind: state.documentKind,
      }),
      storage: createJSONStorage(() => (getRemoteDocumentId() ? noopStorage : localStorage)),
      migrate: migrateCVState,
      // Hydrated manually after mount so server and client render the same HTML first.
      skipHydration: true,
    }
  )
);

import { describe, expect, it } from 'vitest';
import { defaultCoverLetter, defaultCVData, emptyDrafts, migrateCVState, useCVStore } from './cv-store';

describe('cv-store', () => {
  it('migrates v0 full dates to month values', () => {
    const v0 = {
      data: {
        ...defaultCVData,
        workExperience: [{ ...defaultCVData.workExperience[1], startDate: '2017-06-01', endDate: '2020-02-28' }],
        certificates: [{ ...defaultCVData.certificates[0], date: '2022-01-15' }],
      },
    };

    const migrated = migrateCVState(v0, 0);

    expect(migrated.data.workExperience[0].startDate).toBe('2017-06');
    expect(migrated.data.workExperience[0].endDate).toBe('2020-02');
    expect(migrated.data.certificates[0].date).toBe('2022-01');
  });

  it('migrates a removed template (v1 "minimal") to the default', () => {
    expect(migrateCVState({ data: defaultCVData, template: 'minimal' }, 1).template).toBe('classic');
    expect(migrateCVState({ data: defaultCVData, template: 'modern' }, 1).template).toBe('modern');
  });

  it('migrates a removed font to the default', () => {
    expect(migrateCVState({ data: defaultCVData, font: 'trebuchet' }, 2).font).toBe('auto');
    expect(migrateCVState({ data: defaultCVData, font: 'inter' }, 2).font).toBe('inter');
  });

  it('adds, updates and removes work experience', () => {
    const store = useCVStore.getState();
    store.resetCV();
    const before = useCVStore.getState().data.workExperience.length;

    store.addWorkExperience({
      company: 'Acme', companyDescription: '', position: 'Dev', startDate: '2024-01', endDate: '', achievements: [],
    });
    const added = useCVStore.getState().data.workExperience.at(-1)!;
    expect(added.company).toBe('Acme');

    store.addAchievement(added.id, 'Shipped it');
    store.updateWorkExperience(added.id, { position: 'Lead' });
    const updated = useCVStore.getState().data.workExperience.at(-1)!;
    expect(updated).toMatchObject({ position: 'Lead', achievements: ['Shipped it'] });

    store.removeWorkExperience(added.id);
    expect(useCVStore.getState().data.workExperience).toHaveLength(before);
  });

  it('keeps drafts separately and clears them on import and reset', () => {
    const store = useCVStore.getState();
    store.setDraft('certificate', { ...emptyDrafts.certificate, name: 'Half-filled' });
    expect(useCVStore.getState().drafts.certificate.name).toBe('Half-filled');
    expect(useCVStore.getState().data.certificates).toEqual(defaultCVData.certificates);

    store.importCV({ ...defaultCVData, summary: 'Imported' });
    expect(useCVStore.getState().data.summary).toBe('Imported');
    expect(useCVStore.getState().drafts).toEqual(emptyDrafts);

    store.setDraft('education', { ...emptyDrafts.education, university: 'MIT' });
    store.resetCV();
    expect(useCVStore.getState().drafts).toEqual(emptyDrafts);
    expect(useCVStore.getState().data).toEqual(defaultCVData);
  });

  it('switches templates and keeps the choice on import unless the file sets one', () => {
    const store = useCVStore.getState();
    store.setTemplate('modern');
    store.importCV(defaultCVData);
    expect(useCVStore.getState().template).toBe('modern');

    store.importCV(defaultCVData, 'classic');
    expect(useCVStore.getState().template).toBe('classic');

    store.resetCV();
    expect(useCVStore.getState().template).toBe('classic');
  });

  it('edits the cover letter, keeps it on import without one and resets it', () => {
    const store = useCVStore.getState();
    store.updateCoverLetter({ companyName: 'Globex' });
    expect(useCVStore.getState().coverLetter).toEqual({ ...defaultCoverLetter, companyName: 'Globex' });

    store.importCV(defaultCVData);
    expect(useCVStore.getState().coverLetter.companyName).toBe('Globex');

    store.importCV(defaultCVData, undefined, { ...defaultCoverLetter, companyName: 'Initech' });
    expect(useCVStore.getState().coverLetter.companyName).toBe('Initech');

    store.setDocumentKind('letter');
    store.resetCV();
    expect(useCVStore.getState().coverLetter).toEqual(defaultCoverLetter);
    expect(useCVStore.getState().documentKind).toBe('letter');
  });

  it.each(['workExperience', 'education', 'certificates'] as const)('moves entries in %s and ignores impossible moves', (list) => {
    const store = useCVStore.getState();
    store.resetCV();
    const [first, second] = defaultCVData[list].map((entry) => entry.id);
    const ids = () => useCVStore.getState().data[list].map((entry) => entry.id);

    store.moveEntry(list, second, -1);
    expect(ids()).toEqual([second, first]);

    const before = useCVStore.getState().data;
    store.moveEntry(list, second, -1);
    store.moveEntry(list, first, 1);
    store.moveEntry(list, 'missing', 1);
    expect(useCVStore.getState().data).toBe(before);

    store.moveEntry(list, second, 1);
    expect(ids()).toEqual([first, second]);
  });
});

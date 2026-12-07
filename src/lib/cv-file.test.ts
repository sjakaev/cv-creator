import { describe, expect, it } from 'vitest';
import { CVImportError, parseCVFile, serializeCV } from './cv-file';
import { defaultCoverLetter, defaultCVData } from './store/cv-store';

describe('serializeCV / parseCVFile', () => {
  it('round-trips the exported file', () => {
    expect(parseCVFile(serializeCV(defaultCVData)).data).toMatchObject(defaultCVData);
  });

  it('accepts a bare CVData object without the wrapper', () => {
    expect(parseCVFile(JSON.stringify(defaultCVData)).data).toMatchObject(defaultCVData);
  });

  it('rejects invalid JSON and unrelated files with a readable error', () => {
    expect(() => parseCVFile('not json')).toThrow(CVImportError);
    expect(() => parseCVFile('{"name":"package"}')).toThrow("doesn't look like a CV");
    expect(() => parseCVFile('[]')).toThrow(CVImportError);
  });

  it('rejects files from a newer app version', () => {
    const file = JSON.stringify({ app: 'cv-creator', version: 99, data: defaultCVData });
    expect(() => parseCVFile(file)).toThrow('newer version');
  });

  it('normalizes partial and malformed data', () => {
    const { data: cv } = parseCVFile(
      JSON.stringify({
        personalInfo: { firstName: 'Ann', email: 42 },
        workExperience: [
          { company: 'Acme', startDate: '2021-05-17', endDate: 'Present', achievements: ['Did X', null, 7] },
          'garbage',
        ],
        certificates: [{ name: 'Cert', date: '2020-01-01' }],
        unknownField: true,
      }),
    );

    expect(cv.personalInfo).toMatchObject({ firstName: 'Ann', lastName: '', email: '' });
    expect(cv.summary).toBe('');
    expect(cv.skills).toEqual({ description: '' });
    expect(cv.workExperience).toHaveLength(1);
    expect(cv.workExperience[0]).toMatchObject({
      company: 'Acme',
      startDate: '2021-05',
      endDate: 'Present',
      isCurrent: true,
      achievements: ['Did X'],
    });
    expect(cv.workExperience[0].id).toMatch(/\w+/);
    expect(cv.certificates[0].date).toBe('2020-01');
    expect(cv).not.toHaveProperty('unknownField');
  });

  it('restores a known template and ignores unknown ones', () => {
    expect(parseCVFile(serializeCV(defaultCVData, { template: 'modern' })).template).toBe('modern');
    const unknown = JSON.stringify({ app: 'cv-creator', version: 1, template: 'fancy', data: defaultCVData });
    expect(parseCVFile(unknown).template).toBeUndefined();
    expect(parseCVFile(JSON.stringify(defaultCVData)).template).toBeUndefined();
  });

  it('round-trips the cover letter and stays compatible with files that have none', () => {
    const file = serializeCV(defaultCVData, { coverLetter: defaultCoverLetter });
    expect(parseCVFile(file).coverLetter).toEqual(defaultCoverLetter);
    expect(parseCVFile(serializeCV(defaultCVData)).coverLetter).toBeUndefined();

    const partial = JSON.stringify({ data: defaultCVData, coverLetter: { body: 'Hello', closing: 5 } });
    expect(parseCVFile(partial).coverLetter).toEqual({
      companyName: '', jobTitle: '', recipientName: '', greeting: '', body: 'Hello', closing: '',
    });
  });

  it('restores a known font and ignores unknown ones', () => {
    expect(parseCVFile(serializeCV(defaultCVData, { font: 'notoserif' })).font).toBe('notoserif');
    expect(parseCVFile(JSON.stringify({ data: defaultCVData, font: 'comic' })).font).toBeUndefined();
  });
});

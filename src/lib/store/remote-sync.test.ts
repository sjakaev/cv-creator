import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { serializeCV } from '../cv-file';
import { useRemoteStatus } from '../remote-document';
import { defaultCoverLetter, defaultCVData, emptyCoverLetter, useCVStore } from './cv-store';
import { openRemoteDocument, RETRY_DELAY_MS, SAVE_DELAY_MS, startAutosave } from './remote-sync';

const fetchMock = vi.fn();
const status = () => useRemoteStatus.getState().status;
const ok = (body = '') => new Response(body, { status: 200 });

beforeEach(() => {
  vi.useFakeTimers();
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('window', { addEventListener: vi.fn(), removeEventListener: vi.fn() });
  useCVStore.getState().resetCV();
  useCVStore.getState().setTemplate('classic');
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('remote document', () => {
  it('loads the document into the store', async () => {
    const file = serializeCV({ ...defaultCVData, summary: 'Remote summary' }, { template: 'minimal' });
    fetchMock.mockResolvedValue(ok(file));

    await openRemoteDocument('a/b');

    expect(fetchMock.mock.calls[0][0]).toBe('/../api/cv/documents/a%2Fb');
    expect(useCVStore.getState().data.summary).toBe('Remote summary');
    expect(useCVStore.getState().template).toBe('minimal');
    // A document without a letter must not inherit the sample one.
    expect(useCVStore.getState().coverLetter).toEqual(emptyCoverLetter);
    expect(status()).toBe('saved');
  });

  it('fails to open a missing document', async () => {
    fetchMock.mockResolvedValue(new Response('', { status: 404 }));
    await expect(openRemoteDocument('nope')).rejects.toThrow('HTTP 404');
  });

  it('saves once after a burst of edits, with the latest content', async () => {
    fetchMock.mockResolvedValue(ok());
    const stop = startAutosave('doc1');

    useCVStore.getState().updateSummary('one');
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS - 1);
    useCVStore.getState().updateSummary('two');
    useCVStore.getState().updateCoverLetter({ companyName: 'Globex' });
    expect(status()).toBe('unsaved');
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS - 1);
    expect(fetchMock).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/../api/cv/documents/doc1');
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body)).toMatchObject({
      app: 'cv-creator',
      version: 1,
      template: 'classic',
      data: { summary: 'two' },
      coverLetter: { ...defaultCoverLetter, companyName: 'Globex' },
    });
    expect(status()).toBe('saved');
    stop();
  });

  it('ignores changes that are not part of the document', async () => {
    fetchMock.mockResolvedValue(ok());
    const stop = startAutosave('doc1');

    useCVStore.getState().setDocumentKind('letter');
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);

    expect(fetchMock).not.toHaveBeenCalled();
    stop();
  });

  it('retries a failed save', async () => {
    fetchMock.mockResolvedValueOnce(new Response('', { status: 500 })).mockResolvedValue(ok());
    const stop = startAutosave('doc1');

    useCVStore.getState().updateSummary('one');
    await vi.advanceTimersByTimeAsync(SAVE_DELAY_MS);
    expect(status()).toBe('error');

    await vi.advanceTimersByTimeAsync(RETRY_DELAY_MS);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(status()).toBe('saved');
    stop();
  });

  it('sends unsaved changes when stopped', async () => {
    fetchMock.mockResolvedValue(ok());
    const stop = startAutosave('doc1');

    useCVStore.getState().updateSummary('one');
    stop();
    await vi.advanceTimersByTimeAsync(0);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][1].keepalive).toBe(true);
  });
});

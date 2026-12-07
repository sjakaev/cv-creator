import { serializeCV } from '../cv-file';
import { loadRemoteDocument, saveRemoteDocument, useRemoteStatus, type SaveStatus } from '../remote-document';
import { emptyCoverLetter, useCVStore } from './cv-store';

export const SAVE_DELAY_MS = 800;
export const RETRY_DELAY_MS = 5000;

const setStatus = (status: SaveStatus) => useRemoteStatus.setState({ status });

/** Replaces the store content with the remote document. */
export async function openRemoteDocument(id: string): Promise<void> {
  const file = await loadRemoteDocument(id);
  useCVStore.getState().importCV(file.data, file.template, file.coverLetter ?? emptyCoverLetter, file.font);
  setStatus('saved');
}

/**
 * Saves the document back after every change, debounced; a failed save is retried.
 * Returns a function that stops watching and sends any unsaved changes.
 */
export function startAutosave(id: string): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let dirty = false;
  let queue: Promise<void> = Promise.resolve();

  const save = (keepalive = false) => {
    clearTimeout(timer);
    if (!dirty) return;
    dirty = false;
    setStatus('saving');
    // Requests are chained so an older save can never overwrite a newer one.
    queue = queue
      .then(() => {
        const { data, template, font, coverLetter } = useCVStore.getState();
        return saveRemoteDocument(id, serializeCV(data, { template, font, coverLetter }), keepalive);
      })
      .then(
        () => {
          if (!dirty) setStatus('saved');
        },
        () => {
          dirty = true;
          setStatus('error');
          clearTimeout(timer);
          timer = setTimeout(save, RETRY_DELAY_MS);
        },
      );
  };

  const unsubscribe = useCVStore.subscribe((state, previous) => {
    // Drafts and the CV / letter switch are not part of the document.
    if (
      state.data === previous.data &&
      state.template === previous.template &&
      state.font === previous.font &&
      state.coverLetter === previous.coverLetter
    ) {
      return;
    }
    dirty = true;
    setStatus('unsaved');
    clearTimeout(timer);
    timer = setTimeout(save, SAVE_DELAY_MS);
  });

  const flush = () => save(true);
  window.addEventListener('pagehide', flush);

  return () => {
    unsubscribe();
    window.removeEventListener('pagehide', flush);
    flush();
    clearTimeout(timer);
  };
}

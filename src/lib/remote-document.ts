import { create } from 'zustand';
import { parseCVFile, type ParsedCVFile } from './cv-file';

// Remote document mode: opened as "?doc=<id>", the editor loads the document from a host application
// on the same origin and saves changes back to it instead of using localStorage.
// The host serves GET and PUT <API>/<id> with the JSON of an exported CV file.

const DOCUMENTS_API =
  process.env.NEXT_PUBLIC_DOCUMENTS_API || `${process.env.NEXT_PUBLIC_BASE_PATH ?? ''}/../api/cv/documents`;

export type SaveStatus = 'saved' | 'unsaved' | 'saving' | 'error';

/** Save status of the remote document; null outside remote mode. */
export const useRemoteStatus = create<{ status: SaveStatus | null }>(() => ({ status: null }));

export function getRemoteDocumentId(): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get('doc') || null;
}

const documentUrl = (id: string) => `${DOCUMENTS_API}/${encodeURIComponent(id)}`;

export async function loadRemoteDocument(id: string): Promise<ParsedCVFile> {
  const response = await fetch(documentUrl(id), { headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Could not load the document (HTTP ${response.status}).`);
  return parseCVFile(await response.text());
}

/** `keepalive` lets the request outlive the page; browsers allow it only for small bodies. */
export async function saveRemoteDocument(id: string, body: string, keepalive = false): Promise<void> {
  const response = await fetch(documentUrl(id), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body,
    keepalive,
  });
  if (!response.ok) throw new Error(`Could not save the document (HTTP ${response.status}).`);
}

'use client';

import { useState, useEffect } from 'react';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { EditorPanel } from '@/components/form/EditorPanel';
import { CVPreviewWithExport } from '@/components/preview/CVPreviewWithExport';
import { useCVStore } from '@/lib/store/cv-store';
import { COMPACT_QUERY, useMediaQuery } from '@/lib/use-media-query';
import { restoreLocalFont } from '@/lib/local-font';
import { cn } from '@/lib/utils';
import { getRemoteDocumentId } from '@/lib/remote-document';
import { openRemoteDocument, startAutosave } from '@/lib/store/remote-sync';

type View = 'edit' | 'preview';

const VIEWS: { value: View; label: string }[] = [
  { value: 'edit', label: 'Edit' },
  { value: 'preview', label: 'Preview' },
];

export function CVEditor() {
  const compact = useMediaQuery(COMPACT_QUERY);
  const [view, setView] = useState<View>('edit');
  const [hydrated, setHydrated] = useState(false);

  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    restoreLocalFont();
    const remoteId = getRemoteDocumentId();
    if (!remoteId) {
      // Load the saved CV from localStorage only after mount to avoid hydration mismatches.
      // `persist` is missing when storage is unavailable (e.g. blocked cookies) — just use the defaults then.
      Promise.resolve(useCVStore.persist?.rehydrate()).finally(() => setHydrated(true));
      return;
    }

    let cancelled = false;
    let stopAutosave = () => {};
    openRemoteDocument(remoteId).then(
      () => {
        if (cancelled) return;
        stopAutosave = startAutosave(remoteId);
        setHydrated(true);
      },
      (err) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : 'Could not load the document.');
      },
    );
    return () => {
      cancelled = true;
      stopAutosave();
    };
  }, []);

  if (!hydrated) {
    return (
      <div className="h-dvh flex items-center justify-center text-muted-foreground" role={loadError ? 'alert' : undefined}>
        {loadError ?? 'Loading editor…'}
      </div>
    );
  }

  if (compact) {
    return (
      <div className="h-dvh w-full flex flex-col bg-card">
        <div className="border-b p-2">
          <SegmentedControl label="View" value={view} options={VIEWS} onChange={setView} className="flex [&>button]:flex-1 [&>button]:py-2" />
        </div>
        <div className="relative flex-1 min-h-0">
          {/* Hidden with visibility, not display, so the form keeps its scroll position. */}
          <div className={cn('h-full overflow-y-auto p-3', view !== 'edit' && 'invisible')}>
            <EditorPanel />
          </div>
          {/* Mounted only while visible: no PDF rendering behind the form. */}
          {view === 'preview' && (
            <div className="absolute inset-0 p-3">
              <CVPreviewWithExport />
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-dvh w-full p-2 md:p-4">
      <ResizablePanelGroup
        direction="horizontal"
        className="w-full rounded-lg border shadow-sm bg-card"
      >
        <ResizablePanel defaultSize={50} minSize={30}>
          <div className="h-full p-4 overflow-y-auto">
            <EditorPanel />
          </div>
        </ResizablePanel>

        <ResizableHandle withHandle />

        <ResizablePanel defaultSize={50} minSize={30}>
          <div className="h-full p-4">
            <CVPreviewWithExport />
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}

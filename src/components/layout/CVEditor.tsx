'use client';

import { useState, useEffect } from 'react';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';
import { EditorPanel } from '@/components/form/EditorPanel';
import { CVPreviewWithExport } from '@/components/preview/CVPreviewWithExport';
import { useCVStore } from '@/lib/store/cv-store';
import { getRemoteDocumentId } from '@/lib/remote-document';
import { openRemoteDocument, startAutosave } from '@/lib/store/remote-sync';

export function CVEditor() {
  const [direction, setDirection] = useState<'horizontal' | 'vertical'>('horizontal');
  const [hydrated, setHydrated] = useState(false);

  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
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

  useEffect(() => {
    const handleResize = () => {
      setDirection(window.innerWidth < 768 ? 'vertical' : 'horizontal');
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    return () => window.removeEventListener('resize', handleResize);
  }, []);

  if (!hydrated) {
    return (
      <div className="h-screen flex items-center justify-center text-muted-foreground" role={loadError ? 'alert' : undefined}>
        {loadError ?? 'Loading editor…'}
      </div>
    );
  }

  return (
    <div className="h-screen w-full p-2 md:p-4">
      <ResizablePanelGroup
        key={direction}
        direction={direction}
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

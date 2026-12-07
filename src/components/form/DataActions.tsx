'use client';

import { useRef, useState } from 'react';
import { saveAs } from 'file-saver';
import { FileDown, FileUp, RotateCcw } from 'lucide-react';
import { useCVStore } from '@/lib/store/cv-store';
import { buildFilename } from '@/lib/cv-format';
import { CVImportError, MAX_IMPORT_BYTES, parseCVFile, serializeCV } from '@/lib/cv-file';
import { useRemoteStatus, type SaveStatus } from '@/lib/remote-document';
import { Button } from '@/components/ui/button';

type Status = { type: 'success' | 'error'; message: string } | null;

const SAVE_STATUS_TEXT: Record<SaveStatus, string> = {
  saved: 'All changes saved',
  unsaved: 'Unsaved changes…',
  saving: 'Saving…',
  error: 'Could not save — retrying…',
};

/** Backup controls: export the CV to a JSON file, import it back, or reset to the example. */
export function DataActions() {
  const data = useCVStore((state) => state.data);
  const template = useCVStore((state) => state.template);
  const font = useCVStore((state) => state.font);
  const coverLetter = useCVStore((state) => state.coverLetter);
  const importCV = useCVStore((state) => state.importCV);
  const resetCV = useCVStore((state) => state.resetCV);
  const fileInput = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<Status>(null);
  const saveStatus = useRemoteStatus((state) => state.status);

  const handleExport = () => {
    const blob = new Blob([serializeCV(data, { template, font, coverLetter })], { type: 'application/json' });
    saveAs(blob, buildFilename(data, 'json'));
    setStatus(null);
  };

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow re-importing the same file
    if (!file) return;

    try {
      if (file.size > MAX_IMPORT_BYTES) throw new CVImportError('The file is too large (max 1 MB).');
      const imported = parseCVFile(await file.text());
      if (!window.confirm('Replace your current CV with the imported one?')) return;
      importCV(imported.data, imported.template, imported.coverLetter, imported.font);
      setStatus({ type: 'success', message: `Imported “${file.name}”.` });
    } catch (err) {
      const message = err instanceof CVImportError ? err.message : 'Could not read the file.';
      setStatus({ type: 'error', message });
    }
  };

  const handleReset = () => {
    if (window.confirm('Replace your CV with the example data? This cannot be undone.')) {
      resetCV();
      setStatus(null);
    }
  };

  return (
    <div className="flex flex-col items-start sm:items-end gap-1">
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={() => fileInput.current?.click()}>
          <FileUp className="h-4 w-4 mr-2" /> Import
        </Button>
        <Button variant="outline" size="sm" onClick={handleExport}>
          <FileDown className="h-4 w-4 mr-2" /> Export
        </Button>
        <Button variant="outline" size="sm" onClick={handleReset}>
          <RotateCcw className="h-4 w-4 mr-2" /> Reset
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleFile}
        />
      </div>
      {saveStatus && (
        <p role="status" className={`text-sm ${saveStatus === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}>
          {SAVE_STATUS_TEXT[saveStatus]}
        </p>
      )}
      {status && (
        <p
          role="status"
          className={`text-sm ${status.type === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}
        >
          {status.message}
        </p>
      )}
    </div>
  );
}

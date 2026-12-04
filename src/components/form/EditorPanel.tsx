'use client';

import { useCVStore } from '@/lib/store/cv-store';
import type { DocumentKind } from '@/lib/types/cv';
import { SegmentedControl } from '@/components/ui/segmented-control';
import { CVForm } from './CVForm';
import { CoverLetterForm } from './CoverLetterForm';
import { DataActions } from './DataActions';

const DOCUMENTS: { value: DocumentKind; label: string }[] = [
  { value: 'cv', label: 'CV' },
  { value: 'letter', label: 'Cover letter' },
];

/** Left panel: document switch, backup actions and the form for the selected document. */
export function EditorPanel() {
  const kind = useCVStore((state) => state.documentKind);
  const setKind = useCVStore((state) => state.setDocumentKind);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
        <SegmentedControl label="Document" value={kind} options={DOCUMENTS} onChange={setKind} />
        <DataActions />
      </div>

      {/* Both stay mounted so switching back keeps the CV's active tab. */}
      <div hidden={kind !== 'cv'}>
        <CVForm />
      </div>
      <div hidden={kind !== 'letter'}>
        <CoverLetterForm />
      </div>
    </div>
  );
}

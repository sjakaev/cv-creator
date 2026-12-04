'use client';

import { useCVStore } from '@/lib/store/cv-store';
import { TEMPLATES } from '@/lib/templates';
import { SegmentedControl } from '@/components/ui/segmented-control';

const OPTIONS = TEMPLATES.map((t) => ({ value: t.id, label: t.name, title: t.description }));

/** Switches the PDF template; the form data stays the same. */
export function TemplatePicker() {
  const template = useCVStore((state) => state.template);
  const setTemplate = useCVStore((state) => state.setTemplate);

  return <SegmentedControl label="Template" value={template} options={OPTIONS} onChange={setTemplate} />;
}

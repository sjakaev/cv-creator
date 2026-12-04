'use client';

import { useCVStore } from '@/lib/store/cv-store';
import { TEMPLATES } from '@/lib/templates';
import { cn } from '@/lib/utils';

/** Segmented control for switching the PDF template; the form data stays the same. */
export function TemplatePicker() {
  const template = useCVStore((state) => state.template);
  const setTemplate = useCVStore((state) => state.setTemplate);

  return (
    <div role="radiogroup" aria-label="CV template" className="inline-flex rounded-md bg-muted p-1">
      {TEMPLATES.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={template === t.id}
          title={t.description}
          onClick={() => setTemplate(t.id)}
          className={cn(
            'rounded-sm px-3 py-1 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            template === t.id
              ? 'bg-card text-foreground shadow-sm'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {t.name}
        </button>
      ))}
    </div>
  );
}

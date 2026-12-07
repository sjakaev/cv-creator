// Template metadata, kept free of @react-pdf so the store and JSON import can use it.
// All templates are single-column: one reading order is what ATS parsers and AI screeners handle best.

export const TEMPLATES = [
  { id: 'classic', name: 'Classic', description: 'Compact one-pager: underlined headings, role first, skills last' },
  { id: 'modern', name: 'Modern', description: 'Clean sans-serif, ruled headings, skills first, role | company entries' },
] as const;

export type TemplateId = (typeof TEMPLATES)[number]['id'];

export const DEFAULT_TEMPLATE: TemplateId = 'classic';

export function isTemplateId(value: unknown): value is TemplateId {
  return TEMPLATES.some((t) => t.id === value);
}

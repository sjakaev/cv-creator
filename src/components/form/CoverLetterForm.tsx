'use client';

import { useCVStore } from '@/lib/store/cv-store';
import type { CoverLetter } from '@/lib/types/cv';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

type TextField = { key: keyof CoverLetter; label: string; placeholder: string; wide?: boolean };

const FIELDS: TextField[] = [
  { key: 'companyName', label: 'Company', placeholder: 'Acme Corp' },
  { key: 'jobTitle', label: 'Job title', placeholder: 'Senior Frontend Engineer' },
  { key: 'recipientName', label: 'Recipient (optional)', placeholder: 'Jane Doe' },
  { key: 'greeting', label: 'Greeting', placeholder: 'Dear Hiring Manager,' },
];

export function CoverLetterForm() {
  const letter = useCVStore((state) => state.coverLetter);
  const updateCoverLetter = useCVStore((state) => state.updateCoverLetter);
  const fullName = useCVStore((state) =>
    [state.data.personalInfo.firstName, state.data.personalInfo.lastName].filter(Boolean).join(' '),
  );

  return (
    <Card>
      <CardContent className="pt-6 space-y-4">
        <p className="text-sm text-muted-foreground">
          The header (name, title, contacts) comes from the CV&apos;s Personal tab, and the letter uses the same
          template, so both documents look like a set.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {FIELDS.map((field) => (
            <div key={field.key} className="space-y-2">
              <Label htmlFor={`letter-${field.key}`}>{field.label}</Label>
              <Input
                id={`letter-${field.key}`}
                value={letter[field.key]}
                onChange={(e) => updateCoverLetter({ [field.key]: e.target.value })}
                placeholder={field.placeholder}
              />
            </div>
          ))}
        </div>

        <div className="space-y-2">
          <Label htmlFor="letter-body">Letter</Label>
          <Textarea
            id="letter-body"
            value={letter.body}
            onChange={(e) => updateCoverLetter({ body: e.target.value })}
            placeholder="Why you're a great fit for this role…"
            className="min-h-[320px]"
          />
          <p className="text-sm text-muted-foreground">
            Separate paragraphs with an empty line. Supports <span className="font-mono">**bold**</span>,{' '}
            <span className="font-mono">*italic*</span> and <span className="font-mono">- lists</span>.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="letter-closing">Closing</Label>
            <Input
              id="letter-closing"
              value={letter.closing}
              onChange={(e) => updateCoverLetter({ closing: e.target.value })}
              placeholder="Sincerely,"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="letter-signature">Signature</Label>
            <Input id="letter-signature" value={fullName} disabled title="Taken from the Personal tab" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

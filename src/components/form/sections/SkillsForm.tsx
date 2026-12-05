'use client';

import { useCVStore } from '@/lib/store/cv-store';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';

export function SkillsForm() {
  const { data, updateSkills } = useCVStore();
  const { skills } = data;

  const handleSkillsChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    updateSkills(e.target.value);
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="skills">Skills</Label>
            <Textarea
              id="skills"
              value={skills.description}
              onChange={handleSkillsChange}
              placeholder={"**Frontend:** TypeScript, React, Next.js\n**Backend:** Node.js, PostgreSQL"}
              className="min-h-[250px] font-mono"
            />
            <p className="text-sm text-muted-foreground">
              One category per line works best, e.g. <span className="font-mono">**Frontend:** TypeScript, React</span>. Also supported: <span className="font-mono">*italic*</span> and <span className="font-mono">- lists</span>.
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

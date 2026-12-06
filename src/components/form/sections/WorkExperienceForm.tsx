'use client';

import { useState } from 'react';
import { useCVStore } from '@/lib/store/cv-store';
import type { WorkExperienceDraft } from '@/lib/types/cv';
import { PRESENT } from '@/lib/cv-format';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { EntryActions } from '@/components/form/EntryActions';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, X } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

export function WorkExperienceForm() {
  const { data, addWorkExperience, updateWorkExperience, removeWorkExperience, addAchievement, updateAchievement, removeAchievement, moveEntry } = useCVStore();
  const { workExperience } = data;

  // Draft lives in the persisted store, so it survives reloads and tab switches.
  const newExperience = useCVStore((state) => state.drafts.workExperience);
  const setDraft = useCVStore((state) => state.setDraft);
  const resetDraft = useCVStore((state) => state.resetDraft);
  const setNewExperience = (draft: WorkExperienceDraft) => setDraft('workExperience', draft);

  const [errors, setErrors] = useState({
    company: '',
    companyDescription: '',
    position: '',
    startDate: '',
    endDate: '',
    location: '',
  });

  const validateField = (name: string, value: string) => {
    switch (name) {
      case 'company':
      case 'companyDescription':
      case 'position':
      case 'startDate':
        return value.trim() ? '' : 'This field is required';
      case 'endDate':
        // Если это текущее место работы, то конечная дата не требуется
        return newExperience.isCurrent ? '' : (value.trim() ? '' : 'End Date is required');
      default:
        return '';
    }
  };

  const handleNewExperienceChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;

    setErrors({
      ...errors,
      [name]: validateField(name, value),
    });

    setNewExperience({
      ...newExperience,
      [name]: value
    });
  };

  const handleCurrentCheckboxChange = (checked: boolean) => {
    setNewExperience({
      ...newExperience,
      isCurrent: checked,
      endDate: checked ? PRESENT : ''
    });

    if (checked) {
      setErrors({
        ...errors,
        endDate: ''
      });
    }
  };

  const handleAddAchievement = () => {
    setNewExperience({
      ...newExperience,
      achievements: [...newExperience.achievements, '']
    });
  };

  const handleNewAchievementChange = (index: number, value: string) => {
    const updatedAchievements = [...newExperience.achievements];
    updatedAchievements[index] = value;

    setNewExperience({
      ...newExperience,
      achievements: updatedAchievements
    });
  };

  const handleRemoveNewAchievement = (index: number) => {
    const updatedAchievements = [...newExperience.achievements];
    updatedAchievements.splice(index, 1);

    setNewExperience({
      ...newExperience,
      achievements: updatedAchievements
    });
  };

  const handleAddExperience = () => {
    // Validate all fields
    const newErrors = {
      company: validateField('company', newExperience.company),
      companyDescription: validateField('companyDescription', newExperience.companyDescription),
      position: validateField('position', newExperience.position),
      startDate: validateField('startDate', newExperience.startDate),
      endDate: validateField('endDate', newExperience.endDate),
      location: ''
    };

    setErrors(newErrors);

    // Check if there are any errors
    if (Object.values(newErrors).some(error => error !== '')) {
      return;
    }

    // Filter out empty achievements
    const filteredAchievements = newExperience.achievements.filter(a => a.trim() !== '');

    addWorkExperience({
      ...newExperience,
      achievements: filteredAchievements,
    });

    // Reset form
    resetDraft('workExperience');
  };

  const handleExperienceChange = (id: string, field: string, value: string) => {
    updateWorkExperience(id, { [field]: value });
  };

  const handleExperienceCurrentChange = (id: string, checked: boolean) => {
    updateWorkExperience(id, {
      endDate: checked ? PRESENT : '',
      isCurrent: checked
    });
  };

  const handleExperienceAchievementChange = (experienceId: string, index: number, value: string) => {
    updateAchievement(experienceId, index, value);
  };

  const handleAddExperienceAchievement = (experienceId: string) => {
    addAchievement(experienceId, '');
  };

  const handleRemoveExperienceAchievement = (experienceId: string, index: number) => {
    removeAchievement(experienceId, index);
  };

  return (
    <div className="space-y-6">
      {/* Existing Work Experience */}
      {workExperience.map((experience, index) => (
        <Card key={experience.id} role="group" aria-label={experience.company || 'Work experience'}>
          <CardContent className="pt-4">
            <EntryActions
              name={experience.company || 'Work experience'}
              isFirst={index === 0}
              isLast={index === workExperience.length - 1}
              onMove={(step) => moveEntry('workExperience', experience.id, step)}
              onRemove={() => removeWorkExperience(experience.id)}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
              <div className="space-y-2 md:col-span-1">
                <Label htmlFor={`job-company-${experience.id}`}>Company</Label>
                <Input
                  id={`job-company-${experience.id}`}
                  value={experience.company}
                  onChange={(e) => handleExperienceChange(experience.id, 'company', e.target.value)}
                />
              </div>

              <div className="space-y-2 md:col-span-1">
                <Label htmlFor={`job-position-${experience.id}`}>Position</Label>
                <Input
                  id={`job-position-${experience.id}`}
                  value={experience.position}
                  onChange={(e) => handleExperienceChange(experience.id, 'position', e.target.value)}
                />
              </div>

              <div className="space-y-2 md:col-span-1">
                <Label htmlFor={`job-start-${experience.id}`}>Start Date</Label>
                <Input
                  id={`job-start-${experience.id}`}
                  type="month"
                  value={experience.startDate}
                  onChange={(e) => handleExperienceChange(experience.id, 'startDate', e.target.value)}
                />
              </div>

              <div className="space-y-2 md:col-span-1">
                <Label htmlFor={`job-end-${experience.id}`}>End Date</Label>
                <div className="flex flex-col gap-2">
                  <Input
                    id={`job-end-${experience.id}`}
                    type="month"
                    value={experience.endDate !== PRESENT ? experience.endDate : ''}
                    onChange={(e) => handleExperienceChange(experience.id, 'endDate', e.target.value)}
                    disabled={experience.endDate === PRESENT}
                  />
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`current-job-${experience.id}`}
                      checked={experience.endDate === PRESENT}
                      onCheckedChange={(checked) => handleExperienceCurrentChange(experience.id, checked === true)}
                    />
                    <label
                      htmlFor={`current-job-${experience.id}`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      Currently working here
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor={`job-location-${experience.id}`}>Location</Label>
                <Input
                  id={`job-location-${experience.id}`}
                  value={experience.location || ''}
                  onChange={(e) => handleExperienceChange(experience.id, 'location', e.target.value)}
                  placeholder="e.g. San Francisco, CA"
                />
              </div>
            </div>

            <div className="space-y-2 mb-4">
              <Label htmlFor={`job-description-${experience.id}`}>Company Description</Label>
              <Textarea
                id={`job-description-${experience.id}`}
                value={experience.companyDescription}
                onChange={(e) => handleExperienceChange(experience.id, 'companyDescription', e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <p className="text-sm font-medium leading-none">Achievements <span className="ml-2 text-xs font-normal text-muted-foreground">tip: start a line with # to make it a subheading</span></p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleAddExperienceAchievement(experience.id)}
                >
                  <Plus className="h-4 w-4 mr-1" /> Add
                </Button>
              </div>

              {experience.achievements.map((achievement, i) => (
                <div key={i} className="flex gap-2">
                  <Textarea
                    aria-label={`Achievement ${i + 1}`}
                    value={achievement}
                    onChange={(e) => handleExperienceAchievementChange(experience.id, i, e.target.value)}
                    placeholder="Describe your achievement… (start with # for a subheading)"
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleRemoveExperienceAchievement(experience.id, i)}
                    aria-label={`Remove achievement ${i + 1}`}
                    disabled={experience.achievements.length <= 1}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Add New Work Experience */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-medium mb-4">Add New Work Experience</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="company">Company *</Label>
              <Input
                id="company"
                name="company"
                value={newExperience.company}
                onChange={handleNewExperienceChange}
                placeholder="Company Name"
                className={errors.company ? 'border-destructive' : ''}
              />
              {errors.company && <p className="text-destructive text-sm">{errors.company}</p>}
            </div>

            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="position">Position *</Label>
              <Input
                id="position"
                name="position"
                value={newExperience.position}
                onChange={handleNewExperienceChange}
                placeholder="Your job title"
                className={errors.position ? 'border-destructive' : ''}
              />
              {errors.position && <p className="text-destructive text-sm">{errors.position}</p>}
            </div>

            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="startDate">Start Date *</Label>
              <Input
                type="month"
                id="startDate"
                name="startDate"
                value={newExperience.startDate}
                onChange={handleNewExperienceChange}
                className={errors.startDate ? 'border-destructive' : ''}
              />
              {errors.startDate && <p className="text-destructive text-sm">{errors.startDate}</p>}
            </div>

            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="endDate">End Date {newExperience.isCurrent ? '' : '*'}</Label>
              <div className="flex flex-col gap-2">
                <Input
                  type="month"
                  id="endDate"
                  name="endDate"
                  value={newExperience.isCurrent ? '' : newExperience.endDate}
                  onChange={handleNewExperienceChange}
                  className={errors.endDate ? 'border-destructive' : ''}
                  disabled={newExperience.isCurrent}
                />
                {errors.endDate && <p className="text-destructive text-sm">{errors.endDate}</p>}

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="current-job"
                    checked={newExperience.isCurrent}
                    onCheckedChange={(checked) => handleCurrentCheckboxChange(checked === true)}
                  />
                  <label
                    htmlFor="current-job"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Currently working here
                  </label>
                </div>
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                name="location"
                value={newExperience.location}
                onChange={handleNewExperienceChange}
                placeholder="e.g. San Francisco, CA"
              />
            </div>
          </div>

          <div className="space-y-2 mb-4">
            <Label htmlFor="companyDescription">Company Description *</Label>
            <Textarea
              id="companyDescription"
              name="companyDescription"
              value={newExperience.companyDescription}
              onChange={handleNewExperienceChange}
              placeholder="Briefly describe the company and its industry"
              className={errors.companyDescription ? 'border-destructive' : ''}
            />
            {errors.companyDescription && <p className="text-destructive text-sm">{errors.companyDescription}</p>}
          </div>

          <div className="space-y-2 mb-4">
            <div className="flex justify-between items-center">
              <p className="text-sm font-medium leading-none">Achievements <span className="ml-2 text-xs font-normal text-muted-foreground">tip: start a line with # to make it a subheading</span></p>
              <Button
                variant="outline"
                size="sm"
                onClick={handleAddAchievement}
              >
                <Plus className="h-4 w-4 mr-1" /> Add
              </Button>
            </div>

            {newExperience.achievements.map((achievement, index) => (
              <div key={index} className="flex gap-2">
                <Textarea
                  aria-label={`Achievement ${index + 1}`}
                  value={achievement}
                  onChange={(e) => handleNewAchievementChange(index, e.target.value)}
                  placeholder="Describe your achievement… (start with # for a subheading)"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemoveNewAchievement(index)}
                  aria-label={`Remove achievement ${index + 1}`}
                  disabled={newExperience.achievements.length <= 1}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>

          <Button onClick={handleAddExperience}>Add Work Experience</Button>
        </CardContent>
      </Card>
    </div>
  );
}

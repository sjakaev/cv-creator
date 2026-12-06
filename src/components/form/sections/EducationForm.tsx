'use client';

import { useState } from 'react';
import { useCVStore } from '@/lib/store/cv-store';
import type { EducationDraft } from '@/lib/types/cv';
import { PRESENT } from '@/lib/cv-format';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { EntryActions } from '@/components/form/EntryActions';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';

export function EducationForm() {
  const { data, addEducation, updateEducation, removeEducation, moveEntry } = useCVStore();
  const { education } = data;

  // Draft lives in the persisted store, so it survives reloads and tab switches.
  const newEducation = useCVStore((state) => state.drafts.education);
  const setDraft = useCVStore((state) => state.setDraft);
  const resetDraft = useCVStore((state) => state.resetDraft);
  const setNewEducation = (draft: EducationDraft) => setDraft('education', draft);

  const [errors, setErrors] = useState({
    specialization: '',
    university: '',
    startDate: '',
    endDate: '',
    location: ''
  });

  const validateField = (name: string, value: string) => {
    switch (name) {
      case 'specialization':
      case 'university':
      case 'startDate':
        return value.trim() ? '' : 'This field is required';
      case 'endDate':
        // Если это текущее место учебы, то конечная дата не требуется
        return newEducation.isCurrent ? '' : (value.trim() ? '' : 'End Date is required');
      default:
        return '';
    }
  };

  const handleNewEducationChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;

    setErrors({
      ...errors,
      [name]: validateField(name, value),
    });

    setNewEducation({
      ...newEducation,
      [name]: value
    });
  };

  const handleCurrentCheckboxChange = (checked: boolean) => {
    setNewEducation({
      ...newEducation,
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

  const handleAddEducation = () => {
    // Validate all fields
    const newErrors = {
      specialization: validateField('specialization', newEducation.specialization),
      university: validateField('university', newEducation.university),
      startDate: validateField('startDate', newEducation.startDate),
      endDate: validateField('endDate', newEducation.endDate),
      location: ''
    };

    setErrors(newErrors);

    // Check if there are any errors
    if (Object.values(newErrors).some(error => error !== '')) {
      return;
    }

    addEducation(newEducation);

    // Reset form
    resetDraft('education');
  };

  const handleEducationChange = (id: string, field: string, value: string) => {
    updateEducation(id, { [field]: value });
  };

  const handleEducationCurrentChange = (id: string, checked: boolean) => {
    updateEducation(id, {
      endDate: checked ? PRESENT : '',
      isCurrent: checked
    });
  };

  return (
    <div className="space-y-6">
      {/* Existing Education */}
      {education.map((edu, index) => (
        <Card key={edu.id} role="group" aria-label={edu.specialization || 'Education'}>
          <CardContent className="pt-4">
            <EntryActions
              name={edu.specialization || 'Education'}
              isFirst={index === 0}
              isLast={index === education.length - 1}
              onMove={(step) => moveEntry('education', edu.id, step)}
              onRemove={() => removeEducation(edu.id)}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 md:col-span-1">
                <Label htmlFor={`edu-degree-${edu.id}`}>Specialization/Degree</Label>
                <Input
                  id={`edu-degree-${edu.id}`}
                  value={edu.specialization}
                  onChange={(e) => handleEducationChange(edu.id, 'specialization', e.target.value)}
                />
              </div>

              <div className="space-y-2 md:col-span-1">
                <Label htmlFor={`edu-university-${edu.id}`}>University/Institution</Label>
                <Input
                  id={`edu-university-${edu.id}`}
                  value={edu.university}
                  onChange={(e) => handleEducationChange(edu.id, 'university', e.target.value)}
                />
              </div>

              <div className="space-y-2 md:col-span-1">
                <Label htmlFor={`edu-start-${edu.id}`}>Start Date</Label>
                <Input
                  id={`edu-start-${edu.id}`}
                  type="month"
                  value={edu.startDate}
                  onChange={(e) => handleEducationChange(edu.id, 'startDate', e.target.value)}
                />
              </div>

              <div className="space-y-2 md:col-span-1">
                <Label htmlFor={`edu-end-${edu.id}`}>End Date</Label>
                <div className="flex flex-col gap-2">
                  <Input
                    id={`edu-end-${edu.id}`}
                    type="month"
                    value={edu.endDate !== PRESENT ? edu.endDate : ''}
                    onChange={(e) => handleEducationChange(edu.id, 'endDate', e.target.value)}
                    disabled={edu.endDate === PRESENT}
                  />
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      id={`current-edu-${edu.id}`}
                      checked={edu.endDate === PRESENT}
                      onCheckedChange={(checked) => handleEducationCurrentChange(edu.id, checked === true)}
                    />
                    <label
                      htmlFor={`current-edu-${edu.id}`}
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      Currently studying here
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-2 md:col-span-2">
                <Label htmlFor={`edu-location-${edu.id}`}>Location</Label>
                <Input
                  id={`edu-location-${edu.id}`}
                  value={edu.location || ''}
                  onChange={(e) => handleEducationChange(edu.id, 'location', e.target.value)}
                  placeholder="e.g. Berkeley, CA"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}

      {/* Add New Education */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-medium mb-4">Add New Education</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="specialization">Specialization/Degree *</Label>
              <Input
                id="specialization"
                name="specialization"
                value={newEducation.specialization}
                onChange={handleNewEducationChange}
                placeholder="Bachelor in Electronics and Nanoelectronics"
                className={errors.specialization ? 'border-destructive' : ''}
              />
              {errors.specialization && <p className="text-destructive text-sm">{errors.specialization}</p>}
            </div>

            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="university">University/Institution *</Label>
              <Input
                id="university"
                name="university"
                value={newEducation.university}
                onChange={handleNewEducationChange}
                placeholder="Samara National Research University"
                className={errors.university ? 'border-destructive' : ''}
              />
              {errors.university && <p className="text-destructive text-sm">{errors.university}</p>}
            </div>

            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="startDate">Start Date *</Label>
              <Input
                type="month"
                id="startDate"
                name="startDate"
                value={newEducation.startDate}
                onChange={handleNewEducationChange}
                className={errors.startDate ? 'border-destructive' : ''}
              />
              {errors.startDate && <p className="text-destructive text-sm">{errors.startDate}</p>}
            </div>

            <div className="space-y-2 md:col-span-1">
              <Label htmlFor="endDate">End Date {newEducation.isCurrent ? '' : '*'}</Label>
              <div className="flex flex-col gap-2">
                <Input
                  type="month"
                  id="endDate"
                  name="endDate"
                  value={newEducation.isCurrent ? '' : newEducation.endDate}
                  onChange={handleNewEducationChange}
                  className={errors.endDate ? 'border-destructive' : ''}
                  disabled={newEducation.isCurrent}
                />
                {errors.endDate && <p className="text-destructive text-sm">{errors.endDate}</p>}

                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="current-education"
                    checked={newEducation.isCurrent}
                    onCheckedChange={(checked) => handleCurrentCheckboxChange(checked === true)}
                  />
                  <label
                    htmlFor="current-education"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    Currently studying here
                  </label>
                </div>
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <Label htmlFor="location">Location</Label>
              <Input
                id="location"
                name="location"
                value={newEducation.location}
                onChange={handleNewEducationChange}
                placeholder="e.g. Berkeley, CA"
              />
            </div>
          </div>

          <Button onClick={handleAddEducation}>Add Education</Button>
        </CardContent>
      </Card>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { useCVStore } from '@/lib/store/cv-store';
import type { CertificateDraft } from '@/lib/types/cv';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { EntryActions } from '@/components/form/EntryActions';
import { Card, CardContent } from '@/components/ui/card';

export function CertificatesForm() {
  const { data, addCertificate, updateCertificate, removeCertificate, moveEntry } = useCVStore();
  const { certificates } = data;
  
  // Draft lives in the persisted store, so it survives reloads and tab switches.
  const newCertificate = useCVStore((state) => state.drafts.certificate);
  const setDraft = useCVStore((state) => state.setDraft);
  const resetDraft = useCVStore((state) => state.resetDraft);
  const setNewCertificate = (draft: CertificateDraft) => setDraft('certificate', draft);
  
  const [errors, setErrors] = useState({
    name: '',
    issuer: '',
    date: ''
  });

  const validateField = (name: string, value: string) => {
    switch (name) {
      case 'name':
      case 'issuer':
      case 'date':
        return value.trim() ? '' : 'This field is required';
      default:
        return '';
    }
  };

  const handleNewCertificateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    
    setErrors({
      ...errors,
      [name]: validateField(name, value),
    });
    
    setNewCertificate({
      ...newCertificate,
      [name]: value
    });
  };

  const handleAddCertificate = () => {
    // Validate all fields
    const newErrors = {
      name: validateField('name', newCertificate.name),
      issuer: validateField('issuer', newCertificate.issuer),
      date: validateField('date', newCertificate.date)
    };
    
    setErrors(newErrors);
    
    // Check if there are any errors
    if (Object.values(newErrors).some(error => error !== '')) {
      return;
    }
    
    addCertificate(newCertificate);
    
    // Reset form
    resetDraft('certificate');
  };

  const handleCertificateChange = (id: string, field: string, value: string) => {
    updateCertificate(id, { [field]: value });
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground italic">This section is optional. Add certificates if you have any.</p>
      
      {/* Existing Certificates */}
      {certificates.map((certificate, index) => (
        <Card key={certificate.id} role="group" aria-label={certificate.name || 'Certificate'}>
          <CardContent className="pt-4">
            <EntryActions
              name={certificate.name || 'Certificate'}
              isFirst={index === 0}
              isLast={index === certificates.length - 1}
              onMove={(step) => moveEntry('certificates', certificate.id, step)}
              onRemove={() => removeCertificate(certificate.id)}
            />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor={`cert-name-${certificate.id}`}>Certificate Name</Label>
                <Input
                  id={`cert-name-${certificate.id}`}
                  value={certificate.name}
                  onChange={(e) => handleCertificateChange(certificate.id, 'name', e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor={`cert-issuer-${certificate.id}`}>Issuing Organization</Label>
                <Input
                  id={`cert-issuer-${certificate.id}`}
                  value={certificate.issuer}
                  onChange={(e) => handleCertificateChange(certificate.id, 'issuer', e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor={`cert-date-${certificate.id}`}>Date</Label>
                <Input
                  id={`cert-date-${certificate.id}`}
                  type="month"
                  value={certificate.date}
                  onChange={(e) => handleCertificateChange(certificate.id, 'date', e.target.value)}
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor={`cert-url-${certificate.id}`}>URL (optional)</Label>
                <Input
                  id={`cert-url-${certificate.id}`}
                  type="url"
                  value={certificate.url || ''}
                  onChange={(e) => handleCertificateChange(certificate.id, 'url', e.target.value)}
                  placeholder="https://example.com/certificate"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
      
      {/* Add New Certificate */}
      <Card>
        <CardContent className="pt-6">
          <h3 className="text-lg font-medium mb-4">Add New Certificate</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="space-y-2">
              <Label htmlFor="name">Certificate Name *</Label>
              <Input
                id="name"
                name="name"
                value={newCertificate.name}
                onChange={handleNewCertificateChange}
                placeholder="Advanced JavaScript Certification"
                className={errors.name ? 'border-destructive' : ''}
              />
              {errors.name && <p className="text-destructive text-sm">{errors.name}</p>}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="issuer">Issuing Organization *</Label>
              <Input
                id="issuer"
                name="issuer"
                value={newCertificate.issuer}
                onChange={handleNewCertificateChange}
                placeholder="Udemy"
                className={errors.issuer ? 'border-destructive' : ''}
              />
              {errors.issuer && <p className="text-destructive text-sm">{errors.issuer}</p>}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="date">Date *</Label>
              <Input
                id="date"
                name="date"
                type="month"
                value={newCertificate.date}
                onChange={handleNewCertificateChange}
                className={errors.date ? 'border-destructive' : ''}
              />
              {errors.date && <p className="text-destructive text-sm">{errors.date}</p>}
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="url">URL (optional)</Label>
              <Input
                id="url"
                name="url"
                type="url"
                value={newCertificate.url}
                onChange={handleNewCertificateChange}
                placeholder="https://example.com/certificate"
              />
            </div>
          </div>
          
          <Button onClick={handleAddCertificate}>Add Certificate</Button>
        </CardContent>
      </Card>
    </div>
  );
}

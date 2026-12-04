'use client';

import React, { useState } from 'react';
import { saveAs } from 'file-saver';
import { pdf } from '@react-pdf/renderer';
import { Download } from 'lucide-react';
import { CVDocument } from './CVDocument';
import { registerFonts } from './fonts';
import type { CVData } from '@/lib/types/cv';
import type { TemplateId } from '@/lib/templates';
import { buildFilename } from '@/lib/cv-format';
import { Button } from '@/components/ui/button';

registerFonts();

const PDFDownloader: React.FC<{ data: CVData; template: TemplateId }> = ({ data, template }) => {
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Generate on demand instead of keeping a BlobProvider re-rendering on every edit.
  const handleDownload = async () => {
    setIsGenerating(true);
    setError(null);

    try {
      const blob = await pdf(<CVDocument data={data} template={template} />).toBlob();
      saveAs(blob, buildFilename(data, 'pdf'));
    } catch (err) {
      console.error('Error exporting to PDF:', err);
      setError('Failed to generate PDF. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="flex flex-col">
      <Button onClick={handleDownload} disabled={isGenerating}>
        <Download className="h-4 w-4 mr-2" />
        {isGenerating ? 'Generating…' : 'Download PDF'}
      </Button>
      {error && <p className="text-destructive text-sm mt-2">{error}</p>}
    </div>
  );
};

export default PDFDownloader;

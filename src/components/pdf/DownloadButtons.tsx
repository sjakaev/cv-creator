'use client';

import React, { useState } from 'react';
import { saveAs } from 'file-saver';
import { pdf } from '@react-pdf/renderer';
import { Download } from 'lucide-react';
import { PdfDocument } from './CVDocument';
import { reloadFonts } from './fonts';
import type { CoverLetter, CVData, DocumentKind } from '@/lib/types/cv';
import type { FontId } from '@/lib/fonts';
import type { TemplateId } from '@/lib/templates';
import { buildFilename } from '@/lib/cv-format';
import { Button } from '@/components/ui/button';

interface DownloadButtonsProps {
  kind: DocumentKind;
  data: CVData;
  coverLetter: CoverLetter;
  template: TemplateId;
  font: FontId;
}

type Format = 'pdf' | 'docx';

const DownloadButtons: React.FC<DownloadButtonsProps> = (props) => {
  const { kind, data } = props;
  const [generating, setGenerating] = useState<Format | null>(null);
  const [error, setError] = useState<string | null>(null);

  const generate = async (format: Format): Promise<Blob> => {
    if (format === 'docx') {
      const { buildDocx } = await import('@/components/docx/build-docx');
      return buildDocx(props);
    }
    // The live preview has already used the fonts, which can make the text of the next PDF unreadable for ATS.
    reloadFonts();
    return pdf(<PdfDocument {...props} />).toBlob();
  };

  const handleDownload = async (format: Format) => {
    setGenerating(format);
    setError(null);

    try {
      saveAs(await generate(format), buildFilename(data, format, new Date(), kind === 'letter' ? 'cover_letter' : 'cv'));
    } catch (err) {
      console.error(`Error exporting to ${format}:`, err);
      setError(`Failed to generate ${format.toUpperCase()}. Please try again.`);
    } finally {
      setGenerating(null);
    }
  };

  return (
    <div className="flex flex-col">
      <div className="flex gap-2">
        <Button onClick={() => handleDownload('pdf')} disabled={generating !== null} aria-label="Download PDF" title="Download PDF">
          <Download className="h-4 w-4 mr-2" />
          {generating === 'pdf' ? 'Generating…' : 'PDF'}
        </Button>
        <Button variant="outline" onClick={() => handleDownload('docx')} disabled={generating !== null} aria-label="Download DOCX" title="Download for Microsoft Word">
          <Download className="h-4 w-4 mr-2" />
          {generating === 'docx' ? 'Generating…' : 'DOCX'}
        </Button>
      </div>
      {error && <p className="text-destructive text-sm mt-2">{error}</p>}
    </div>
  );
};

export default DownloadButtons;

import path from 'node:path';
import { renderToBuffer } from '@react-pdf/renderer';
import { CoverLetterDocument, CVDocument } from '@/components/pdf/CVDocument';
import { reloadFonts } from '@/components/pdf/fonts';
import { CVImportError, MAX_IMPORT_BYTES, parseCVFile } from '@/lib/cv-file';
import { buildFilename } from '@/lib/cv-format';
import { DEFAULT_FONT, isFontId, resolveFont } from '@/lib/fonts';
import { DEFAULT_TEMPLATE, isTemplateId } from '@/lib/templates';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const FONTS_DIR = path.join(process.cwd(), 'public/fonts');

let queue: Promise<unknown> = Promise.resolve();

/** Renders one document at a time, each with freshly loaded fonts (see reloadFonts). */
function renderPdf(document: Parameters<typeof renderToBuffer>[0]): Promise<Buffer> {
  const result = queue.then(() => {
    reloadFonts(FONTS_DIR);
    return renderToBuffer(document);
  });
  queue = result.catch(() => {});
  return result;
}

const error = (status: number, message: string) => Response.json({ error: message }, { status });

/**
 * Renders a CV or a cover letter to PDF.
 * Body: { kind?: "cv" | "letter", template?, font?, data, coverLetter?, date?: "YYYY-MM-DD" } — an exported
 * CV file with `kind` added works as is. `data` is normalized the same way as a JSON import.
 */
export async function POST(request: Request) {
  const tooLarge = () => error(413, 'The request body is too large (max 1 MB).');
  if (Number(request.headers.get('content-length')) > MAX_IMPORT_BYTES) return tooLarge();
  const text = await request.text();
  if (Buffer.byteLength(text) > MAX_IMPORT_BYTES) return tooLarge();

  let body: { kind?: unknown; template?: unknown; font?: unknown; date?: unknown } | null;
  try {
    body = JSON.parse(text);
  } catch {
    return error(400, 'The body is not valid JSON.');
  }

  const kind = body?.kind ?? 'cv';
  if (kind !== 'cv' && kind !== 'letter') return error(400, 'kind must be "cv" or "letter".');

  const template = body?.template ?? DEFAULT_TEMPLATE;
  if (!isTemplateId(template)) return error(400, 'Unknown template.');

  const requestedFont = body?.font ?? DEFAULT_FONT;
  if (!isFontId(requestedFont)) return error(400, 'Unknown font.');
  // Trebuchet MS exists only in the browser of a user who connected it.
  const font = resolveFont(requestedFont, template, false);

  let date = new Date();
  if (body?.date !== undefined) {
    if (typeof body.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
      return error(400, 'date must look like "2026-12-04".');
    }
    // Local noon: the letter prints the local date and the filename uses the UTC one.
    date = new Date(`${body.date}T12:00:00`);
    if (Number.isNaN(date.getTime())) return error(400, 'date must look like "2026-12-04".');
  }

  let parsed;
  try {
    parsed = parseCVFile(text);
  } catch (err) {
    if (err instanceof CVImportError) return error(400, err.message);
    throw err;
  }
  const { data, coverLetter } = parsed;
  if (kind === 'letter' && !coverLetter) return error(400, 'coverLetter is required when kind is "letter".');

  const buffer = await renderPdf(
    kind === 'letter' ? (
      <CoverLetterDocument info={data.personalInfo} letter={coverLetter!} template={template} font={font} date={date} />
    ) : (
      <CVDocument data={data} template={template} font={font} />
    ),
  );

  const filename = buildFilename(data, 'pdf', date, kind === 'letter' ? 'cover_letter' : 'cv');
  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Length': String(buffer.length),
      // Header values must be ASCII; filename* carries the real (possibly Cyrillic) name.
      'Content-Disposition': `attachment; filename="${filename.replace(/[^\x20-\x7e]/g, '_')}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
      'Cache-Control': 'no-store',
    },
  });
}

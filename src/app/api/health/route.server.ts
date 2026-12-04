import { TEMPLATES } from '@/lib/templates';

export const dynamic = 'force-dynamic';

export function GET() {
  return Response.json({ ok: true, templates: TEMPLATES.map((t) => t.id) });
}

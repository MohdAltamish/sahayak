// POST /api/sync
// Mock sync endpoint for Round 2 prototype.
// Validates visit payloads with Zod, stores nothing, and logs only counts (never PII/patient data).

import { z } from 'zod';

const SyncVisitSchema = z
  .object({
    id: z.string().min(1),
    confirmed_by_user: z.boolean().optional(),
  })
  .passthrough();

const SyncRequestSchema = z.object({
  visits: z.array(SyncVisitSchema).max(500),
});

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  let body;
  try {
    body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
  } catch {
    return res.status(400).json({ ok: false, error: 'Invalid JSON body' });
  }

  const parsed = SyncRequestSchema.safeParse(body);
  if (!parsed.success) {
    return res.status(400).json({
      ok: false,
      error: 'Invalid sync payload',
      details: parsed.error.flatten(),
    });
  }

  const visits = parsed.data.visits;
  const synced = visits.map((v) => v.id);

  // Log only counts, never patient names or clinical details
  console.log(`[sync] synced ${synced.length} visit(s)`);

  return res.status(200).json({
    ok: true,
    synced,
  });
}

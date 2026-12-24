import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { z } from 'zod'
import type { Repository } from '../../database/repository.ts'

export async function download(db: Repository, storage: string, id: string, manifest: boolean) {
  if (!z.uuid().safeParse(id).success) return new Response(null, { status: 404 })
  const job = db.job(id)
  if (!job?.format || (manifest && job.format !== 'factory')) return new Response(null, { status: 404 })
  if (manifest)
    return Response.json({
      name: 'HomePanel · Waveshare 7B',
      version: String(job.revision),
      builds: [{ chipFamily: 'ESP32-S3', parts: [{ path: '/api/artifacts/' + id, offset: 0 }] }],
    })
  const file = await readFile(join(storage, 'artifacts', id + '.bin'))
  return new Response(new Uint8Array(file), {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': 'attachment; filename="homepanel.' + job.format + '.bin"',
    },
  })
}

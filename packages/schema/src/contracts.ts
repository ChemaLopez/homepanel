import { z } from 'zod'
export const action = z.enum(['validate', 'build', 'publish'])
export const jobRequest = z.object({ revision: z.int().positive(), confirm: z.boolean().optional() })
export const work = z.object({
  id: z.uuid(),
  action,
  yaml: z.string().min(1).max(4000000),
  device: z.string().regex(/^[a-z0-9][a-z0-9-]{0,62}$/),
})
export type Work = z.infer<typeof work>
export const progress = z.object({
  kind: z.enum(['log', 'complete', 'failed']),
  message: z.string().max(512),
})
export type Progress = z.infer<typeof progress>

import { z } from 'zod'
import { lazyZodSchema } from '../../shared/schema/lazy-zod-schema'
import { ProjectContextSnapshotSchema } from '../../shared/project-context/project-context-contract'

const PacketSchema = lazyZodSchema(() =>
  z.object({
    sessionId: z.string(),
    sessionName: z.string(),
    agent: z.string(),
    clientMessageId: z.string(),
    entries: z.array(z.object({ id: z.string(), revision: z.number().int().positive() })),
    preparedAt: z.number()
  })
)

export const ProjectContextFileSchema = lazyZodSchema(() =>
  ProjectContextSnapshotSchema.extend({
    schemaVersion: z.literal(1),
    packets: z.array(PacketSchema).max(512)
  })
)

export type ProjectContextFile = z.infer<typeof ProjectContextFileSchema>
export type ProjectContextPacket = z.infer<typeof PacketSchema>

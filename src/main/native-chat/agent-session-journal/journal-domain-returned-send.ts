import type Database from '../../sqlite/sync-database'
import type { AgentJournalSubmission } from '../../../shared/agent-session/journal/agent-session-journal-types'
import { readAgentSessionFailureFact } from '../../../shared/agent-session/failures/agent-session-failure'
import { agentJournalItemKey } from '../../../shared/agent-session/journal/agent-session-journal-item-key'
import { structuredAgentSessionCommandTurnIdentity } from '../../../shared/agent-session/view/structured-agent-session-command-turn-identity'
import { agentSessionSendBodyFingerprint } from '../../../shared/agent-session/requests/structured-agent-session-send-mutation'
import {
  insertJournalDomainQueueRow,
  journalDomainQueueRow,
  replaceJournalDomainQueueRow,
  type JournalDomainQueueRow
} from './journal-domain-queue-rows'
import {
  readJournalDomainSubmissionBody,
  type JournalDomainSubmissionAttempt,
  type JournalDomainSubmissionTarget
} from './journal-domain-submission-records'
import type { QueuedMessageRow } from './queued-messages/queued-message-table'
import { rejectedCardTransition } from './queued-messages/journal-queue-fold'

export function settleJournalRefusedCard(
  db: Database.Database,
  target: JournalDomainSubmissionTarget,
  linked: JournalDomainQueueRow,
  submission: AgentJournalSubmission
): QueuedMessageRow | null {
  const reported =
    db
      .prepare('SELECT 1 FROM journal_items WHERE session_id=? AND epoch=? AND item_id=?')
      .get(
        target.sessionId,
        target.epoch,
        agentJournalItemKey(structuredAgentSessionCommandTurnIdentity(submission.clientMessageId))
      ) !== undefined
  const settled = rejectedCardTransition(linked.card, submission, reported)
  if (settled === linked.card) {
    return null
  }
  replaceJournalDomainQueueRow(db, target, linked, settled)
  return settled
}

export function frontJournalReturnedSends(
  db: Database.Database,
  target: JournalDomainSubmissionTarget,
  count: number
): number {
  const row = db
    .prepare(
      'SELECT MIN(position) AS position FROM journal_queue_cards WHERE session_id=? AND epoch=?'
    )
    .get(target.sessionId, target.epoch)
  return Math.min(0, Number(row?.position ?? 0)) - count
}

export function providerRefusedBeforeAcceptance(submission: AgentJournalSubmission): boolean {
  const fact = readAgentSessionFailureFact(submission.rejection)
  return (
    submission.dispatchState === 'rejected' &&
    fact?.kind === 'providerRejected' &&
    fact.neverReachedAgent === true &&
    !submission.answeredInTurn &&
    !submission.providerItemId &&
    submission.queuedMessageId === undefined &&
    submission.keptAsQueuedMessageId === undefined
  )
}

export function keepJournalDirectSendAsReturned(
  db: Database.Database,
  target: JournalDomainSubmissionTarget,
  attempt: JournalDomainSubmissionAttempt,
  rejected: Pick<AgentJournalSubmission, 'reason' | 'rejection'>,
  position?: number
): QueuedMessageRow | null {
  const { admission, submission } = attempt
  const personal =
    admission.sourceKind === 'user' ||
    (admission.sourceKind === null && admission.origin === 'client')
  if (
    !personal ||
    admission.familyId !== null ||
    journalDomainQueueRow(db, target, submission.clientMessageId)
  ) {
    return null
  }
  const body =
    admission.body ?? readJournalDomainSubmissionBody(db, target, submission.clientMessageId)
  if (body?.role !== 'user' || body.from || body.command) {
    return null
  }
  const card: QueuedMessageRow = {
    messageId: submission.clientMessageId,
    body,
    position: position ?? frontJournalReturnedSends(db, target, 1),
    fingerprint: agentSessionSendBodyFingerprint(target.sessionId, body),
    state: 'returned',
    holdReason: null,
    returnedReason: rejected.reason,
    returnedRejection: rejected.rejection ?? null,
    consumedAs: null,
    queuedAt: { epoch: target.epoch, sequence: submission.acceptedSequence ?? 0 },
    deliveryMode: 'queue',
    unattended: !attempt.admittedPersonal,
    ...(admission.options ? { options: admission.options } : {})
  }
  insertJournalDomainQueueRow(db, target, card)
  return card
}

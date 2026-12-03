import type Database from '../../sqlite/sync-database'
import { writeJournalDomainDispatchAttempt } from './journal-domain-dispatch-attempt'
import {
  keepJournalDirectSendAsReturned,
  providerRefusedBeforeAcceptance
} from './journal-domain-returned-send'
import {
  readJournalDomainSubmissionAttempt,
  type JournalDomainSubmissionTarget
} from './journal-domain-submission-records'
import { appendJournalSqlEvent } from './journal-sql-event-tail'

/** Older hosts kept explicit refusals without a retry card. A newer send of the same body supersedes the old one. */
export function returnOpeningRefusedSends(
  db: Database.Database,
  target: JournalDomainSubmissionTarget,
  savedAt: number
): void {
  const prefix = [target.sessionId, target.epoch] as const
  const candidates = db
    .prepare(`SELECT prior.message_id FROM journal_submission_attempts AS prior
    WHERE prior.session_id=? AND prior.epoch=? AND prior.current=1 AND prior.request_failure=1
      AND prior.dispatch_state='rejected' AND prior.admitted_personal=1 AND prior.admission_family_id IS NULL
      AND prior.echo_observed=0 AND json_extract(prior.payload_json,'$.rejection.kind')='providerRejected'
      AND json_extract(prior.payload_json,'$.keptAsQueuedMessageId') IS NULL
      AND NOT EXISTS(SELECT 1 FROM journal_send_receipts AS receipt
        WHERE receipt.session_id=prior.session_id AND receipt.epoch=prior.epoch AND receipt.message_id=prior.message_id)
      AND NOT EXISTS(SELECT 1 FROM journal_submission_attempts AS newer
        WHERE newer.session_id=prior.session_id AND newer.epoch=prior.epoch AND newer.current=1
          AND newer.fingerprint=prior.fingerprint AND newer.ordinal>prior.ordinal)
    ORDER BY prior.ordinal DESC`)
    .all(...prefix)
  for (const row of candidates) {
    const attempt = readJournalDomainSubmissionAttempt(db, target, String(row.message_id), false)
    if (!attempt || !providerRefusedBeforeAcceptance(attempt.submission)) {
      continue
    }
    const card = keepJournalDirectSendAsReturned(db, target, attempt, attempt.submission)
    if (!card) {
      continue
    }
    writeJournalDomainDispatchAttempt(db, target, {
      ...attempt,
      submission: { ...attempt.submission, keptAsQueuedMessageId: card.messageId }
    })
    const head = db
      .prepare('SELECT last_sequence FROM journal_chat_state WHERE session_id=? AND epoch=?')
      .get(...prefix)!
    appendJournalSqlEvent(db, target, Number(head.last_sequence) + 1, savedAt, {
      items: [],
      submissions: [card.messageId],
      cards: [card.messageId]
    })
  }
}

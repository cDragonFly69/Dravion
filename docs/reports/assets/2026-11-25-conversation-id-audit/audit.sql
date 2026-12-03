.bail on
.headers on
.mode tabs
.timeout 3000
PRAGMA query_only = ON;
BEGIN;

WITH messages(channel, author) AS (
  SELECT json_extract(body, '$.channel_id'),
         json_extract(json_extract(body, '$.body'), '$.authorKind')
  FROM records WHERE family = 'desktop:message'
  UNION ALL
  SELECT json_extract(body, '$.channelID'), json_extract(body, '$.authorKind')
  FROM records WHERE family = 'work:message'
)
SELECT channel, author, count(*) AS messages
FROM messages WHERE channel IN ('dm:engineer', 'assistant:personal')
GROUP BY channel, author ORDER BY channel, author;

WITH owners(channel, owner) AS (
  VALUES ('dm:engineer', 'engineer'), ('assistant:personal', 'assistant')
), channels(item) AS (
  SELECT json_extract(body, '$.body')
  FROM records WHERE family = 'desktop:object' AND id LIKE '["channel",%'
)
SELECT owners.channel, count(channels.item) AS independent_history_channels,
       count(CASE WHEN json_extract(channels.item, '$.archivedAt') IS NOT NULL THEN 1 END) AS archived
FROM owners LEFT JOIN channels ON json_extract(channels.item, '$.conversationOwnerID') = owners.owner
GROUP BY owners.channel ORDER BY owners.channel;

WITH legacy(item) AS (
  SELECT json_extract(body, '$.body')
  FROM records WHERE family = 'desktop:object' AND id LIKE '["assignment",%'
), assignment_channels(channel, item) AS (
  SELECT coalesce(json_extract(item, '$.channelID'), 'dm:' || json_extract(item, '$.ownerID')), item
  FROM legacy
)
SELECT channel, json_extract(item, '$.state') AS state, count(*) AS assignments
FROM assignment_channels WHERE channel IN ('dm:engineer', 'assistant:personal')
GROUP BY channel, state ORDER BY channel, state;

WITH legacy(item) AS (
  SELECT json_extract(body, '$.body')
  FROM records WHERE family = 'desktop:object' AND id LIKE '["assignment",%'
), thread_keys(channel, thread) AS (
  SELECT DISTINCT coalesce(json_extract(item, '$.channelID'), 'dm:' || json_extract(item, '$.ownerID')),
         json_extract(item, '$.threadID') FROM legacy
)
SELECT channel, thread, json_extract(json_extract(records.body, '$.body'), '$.sessionID') AS legacy_native_session_id
FROM thread_keys JOIN records ON records.family = 'desktop:object'
  AND records.id = json_array('thread', thread_keys.thread)
WHERE channel IN ('dm:engineer', 'assistant:personal')
ORDER BY channel, thread;

WITH assignments AS (
  SELECT id, json_extract(body, '$.channelID') AS channel,
         json_extract(body, '$.currentAttemptId') AS attempt,
         json_extract(body, '$.requestMessageID') AS request,
         json_extract(body, '$.result.outcome') AS outcome,
         json_extract(body, '$.binding.modelID') AS model
  FROM records WHERE family = 'work:assignment'
    AND json_extract(body, '$.channelID') IN ('dm:engineer', 'assistant:personal')
)
SELECT a.channel, json_extract(m.body, '$.seq') AS request_sequence, a.model, a.outcome,
       json_extract(c.body, '$.resumed') AS resumed,
       json_extract(e.payload, '$.nativeSessionID') AS accepted_native_session_id
FROM assignments a
LEFT JOIN records m ON m.family = 'work:message' AND m.id = a.request
LEFT JOIN records c ON c.family = 'work:call-session' AND c.id = a.attempt
LEFT JOIN events e ON e.type = 'execution.accepted' AND e.aggregate_id = a.id
  AND json_extract(e.payload, '$.attemptID') = a.attempt
ORDER BY a.channel, request_sequence, e.seq;
ROLLBACK;

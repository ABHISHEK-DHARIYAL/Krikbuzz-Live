<!-- How the system fits together and where it will break. -->
<!-- Read with README.md. -->
# Architecture

    simulator -> MongoDB (Ball) -> wsHub -> pubsub (memory or Redis) -> fans
                      |-> prediction scoring   |-> AI commentary and summaries

One Node process serves REST, WebSocket and the built frontend. A ball is saved, then broadcast; commentary follows separately so the LLM never delays it.

## 1. How does a reconnecting fan get missed balls without gaps or duplicates?
Every ball has an increasing `seq`, unique per match. The client reconnects with `?since=<last seq>`. `replayBuffer.js` then:
1. Is registered for live events *before* the database query, and queues them.
2. Sends stored balls with `seq > since` in ascending order.
3. Flushes queued balls with `seq > lastSentSeq`, then switches to live, with no `await` in between.

A later jump in `seq` triggers another database replay. Limit: commentary added to an already received ball while offline is not resent.

## 2. How are AI hallucinations prevented?
They are reduced, not eliminated.
- **Commentary:** the model gets only that ball's JSON, with a "do not invent" prompt. The text is not fact-checked.
- **Ask the Match:** `statsExtractor.js` computes exact JSON from stored balls in code. The model gets only that and the question, with a strict refusal prompt. It covers the current innings.
- **Summaries:** replies quoting a number absent from the JSON are replaced by fixed highlights. A real number tied to the wrong player would pass.
- **Outage:** a 4s timeout and fixed fallbacks.

## 3. What breaks first at 100,000 concurrent fans?
**Socket fan-out.** One event loop loops over every socket for each ball and commentary message, and each socket holds memory. **Reconnect storms** come next: each client queries MongoDB, and clients with a low `since` pull large histories.

| Fix | Status |
|---|---|
| Many stateless WebSocket gateways behind a load balancer | to do |
| Redis pub/sub between instances | built (`pubsub.js`) |
| Simulator as a single separate worker | to do |
| Redis ring buffer of recent balls, so replay skips MongoDB | to do |
| Read replicas for older history (watch replication lag) | to do |
| Random jitter on reconnect backoff | to do |
| Cap replay size; send a score snapshot to new fans | to do |
| Shared Redis rate limits | to do |

Capacity per gateway is unknown until load tested; the 50-client test checks correctness, not this scale.

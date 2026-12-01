const sessionRepository = require('../repositories/session.repository');
const runRepository = require('../repositories/run.repository');
const { inTransaction } = require('../repositories/transaction');
const scoring = require('./scoring');

// The tournament ends ONLY when the shared timer runs out. There is no background job,
// so the first request that arrives after ends_at closes the game: every run that is
// still active gets its final score, and the game becomes FINISHED.

function hasExpired(session) {
  return session.status === 'ACTIVE'
    && session.ends_at
    && Date.now() >= new Date(session.ends_at).getTime();
}

async function finalize(sessionId) {
  return inTransaction(async (t) => {
    const session = await sessionRepository.findByIdForUpdate(sessionId, t);
    // Another request may have closed it a moment ago: then there is nothing to do.
    if (!session || !hasExpired(session)) return session;

    const runs = await runRepository.findActiveBySession(sessionId, t);
    for (const run of runs) {
      await runRepository.update(run, {
        status: 'FINISHED',
        final_score: scoring.finalScore(run.accumulated_points, run.energy, false),
        ended_at: session.ends_at,
      }, t);
    }
    return sessionRepository.update(session, { status: 'FINISHED' }, t);
  });
}

function finalizeIfExpired(session) {
  return hasExpired(session) ? finalize(session.session_id) : session;
}

// Used before the Hub reads /results, so a game whose time is up is already FINISHED.
async function finalizeAllExpired() {
  const ids = await sessionRepository.findExpiredActiveIds();
  for (const id of ids) {
    await finalize(id);
  }
  return ids.length;
}

module.exports = { hasExpired, finalizeIfExpired, finalizeAllExpired };

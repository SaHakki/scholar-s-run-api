// Scoring and ranking rules as PURE functions: numbers in, numbers out.
// Nothing here touches the database, so Week 14 can unit test every edge.
const rules = require('../config/game-rules');

// choice_index 0..3 -> 'A'..'D'. Anything else gives undefined.
function letterOf(choiceIndex) {
  return rules.CHOICE_LETTERS[choiceIndex];
}

function pointsForAnswer(isCorrect) {
  return isCorrect ? rules.POINTS_PER_CORRECT : 0;
}

// A perfect Social Hall visit multiplies the points earned THERE by 2.5.
// This returns only the EXTRA points.
function socialHallBonus(pointsEarnedInVisit) {
  return Math.round(
    pointsEarnedInVisit * (rules.SOCIAL_HALL_MULTIPLIER - 1)
  );
}

// Survivors: points x (1 + remaining Energy / 10).
// Eliminated players keep their accumulated points without a multiplier.
function finalScore(points, energy, eliminated) {
  if (eliminated) return points;
  return Math.round(points * (1 + energy / 10) * 100) / 100;
}

// Negative means player A has higher accuracy.
function compareAccuracy(a, b) {
  const aNum = a.total === 0 ? 0 : a.correct;
  const aDen = a.total === 0 ? 1 : a.total;
  const bNum = b.total === 0 ? 0 : b.correct;
  const bDen = b.total === 0 ? 1 : b.total;

  return bNum * aDen - aNum * bDen;
}

// Ranking order:
// 1. Higher score
// 2. Higher accuracy
// 3. Higher total correct answers
//
// Players equal on all three share a rank: 1, 2, 2, 4.
function rankPlayers(players) {
  const sorted = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;

    const accuracyDifference = compareAccuracy(a, b);
    if (accuracyDifference !== 0) return accuracyDifference;

    if (b.correct !== a.correct) {
      return b.correct - a.correct;
    }

    // Deterministic ordering for players with equal ranking criteria.
    return String(a.nickname || '').localeCompare(String(b.nickname || ''));
  });

  let previous = null;
  let currentRank = 0;

  return sorted.map((player, index) => {
    const tied =
      previous !== null &&
      previous.score === player.score &&
      compareAccuracy(previous, player) === 0 &&
      previous.correct === player.correct;

    if (!tied) {
      currentRank = index + 1;
    }

    const rankedPlayer = { ...player, rank: currentRank };
    previous = rankedPlayer;

    return rankedPlayer;
  });
}

module.exports = {
  letterOf,
  pointsForAnswer,
  socialHallBonus,
  finalScore,
  compareAccuracy,
  rankPlayers,
};


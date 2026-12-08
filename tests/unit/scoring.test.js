// UNIT tests of the scoring and ranking rules. These are pure functions: numbers in,
// numbers out, so no database and no fakes are needed.
const scoring = require('../../src/services/scoring');

describe('answers', () => {
  test('choice_index 0 to 3 maps to the letters A to D, anything else to nothing', () => {
    expect(scoring.letterOf(0)).toBe('A');
    expect(scoring.letterOf(3)).toBe('D');
    expect(scoring.letterOf(4)).toBeUndefined();
    expect(scoring.letterOf(-1)).toBeUndefined();
  });

  test('a correct answer is worth 20 points and a wrong one nothing', () => {
    expect(scoring.pointsForAnswer(true)).toBe(20);
    expect(scoring.pointsForAnswer(false)).toBe(0);
  });
});

describe('the Social Hall bonus', () => {
  test('a perfect 10 of 10 turns 200 points into 500 (the bonus is the extra 300)', () => {
    expect(scoring.socialHallBonus(200)).toBe(300);
    expect(200 + scoring.socialHallBonus(200)).toBe(500);
  });

  test('no points earned means no bonus', () => {
    expect(scoring.socialHallBonus(0)).toBe(0);
  });
});

describe('final score', () => {
  test('survivors get points x (1 + Energy / 10)', () => {
    expect(scoring.finalScore(400, 4, false)).toBe(560);
    expect(scoring.finalScore(380, 3, false)).toBe(494);
  });

  test('a survivor with 0 points scores 0 whatever the Energy', () => {
    expect(scoring.finalScore(0, 5, false)).toBe(0);
  });

  test('an eliminated player keeps the points, with no Energy multiplier', () => {
    expect(scoring.finalScore(280, 0, true)).toBe(280);
  });
});

describe('ranking', () => {
  const p = (nickname, score, correct, total) => ({ nickname, score, correct, total });

  test('equal scores share a rank and the next rank is skipped: 1, 2, 2, 4', () => {
    const ranked = scoring.rankPlayers([p('a', 500, 10, 10), p('b', 300, 6, 10), p('c', 300, 6, 10), p('d', 100, 5, 5)]);
    expect(ranked.map((r) => [r.nickname, r.rank])).toEqual([['a', 1], ['b', 2], ['c', 2], ['d', 4]]);
  });

  test('a tie on score is broken by answer accuracy', () => {
    const ranked = scoring.rankPlayers([p('low', 300, 6, 12), p('high', 300, 6, 8)]);
    expect(ranked.map((r) => [r.nickname, r.rank])).toEqual([['high', 1], ['low', 2]]);
  });

  test('players with nothing yet are tied at rank 1 and always listed in the same order', () => {
    const one = scoring.rankPlayers([p('Scholar B', 0, 0, 0), p('Scholar A', 0, 0, 0)]);
    const two = scoring.rankPlayers([p('Scholar A', 0, 0, 0), p('Scholar B', 0, 0, 0)]);
    expect(one.map((r) => [r.nickname, r.rank])).toEqual([['Scholar A', 1], ['Scholar B', 1]]);
    expect(two.map((r) => r.nickname)).toEqual(['Scholar A', 'Scholar B']);
  });
});

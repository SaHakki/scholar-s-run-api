// Numbers that come from the approved game rules, kept in ONE place.
module.exports = {
  SOCIAL_HALL_NAME: 'The Social Hall',   // must match the name in the locations seeder
  SOCIAL_HALL_QUESTIONS: 10,             // the Social Hall has exactly 10 questions
  SOCIAL_HALL_MULTIPLIER: 2.5,           // perfect 10/10 there: points x 2.5
  STARTING_ENERGY: 5,
  POINTS_PER_CORRECT: 20,
  DEFAULT_DURATION_SECONDS: 720,         // 12 minutes
  MIN_DURATION_SECONDS: 5,               // proposal: shorter games exist only for tests
  MAX_DURATION_SECONDS: 720,
  MAX_BULK_QUESTIONS: 40,                // proposal: most questions one bulk request may add
  CHOICE_LETTERS: ['A', 'B', 'C', 'D'],  // choice_index 0 to 3
};

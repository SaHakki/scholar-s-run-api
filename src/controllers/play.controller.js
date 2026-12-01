const { matchedData } = require('express-validator');
const playService = require('../services/play.service');
const { runJson } = require('./run.controller');

async function move(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { location_id: locationId } = matchedData(req, { locations: ['body'] });
  const { visit, location, questionCount } = await playService.move(code, locationId, req.user);
  res.status(200).json({
    visit: {
      visit_number: visit.visit_number,
      location_id: location.location_id,
      location: location.name,
      question_count: questionCount,
    },
  });
}

// choices are listed in order: index 0 is A, 1 is B, 2 is C, 3 is D. correct_choice is never sent.
async function questions(req, res) {
  const { code, locationId } = matchedData(req, { locations: ['params'] });
  const { visit, total, remaining } = await playService.questionsHere(code, locationId, req.user);
  res.status(200).json({
    visit_number: visit.visit_number,
    location_id: visit.location_id,
    total,
    remaining: remaining.length,
    questions: remaining.map((question) => ({
      id: question.question_id,
      question_text: question.question_text,
      choices: [question.choice_a, question.choice_b, question.choice_c, question.choice_d],
      picture: question.picture,
    })),
  });
}

// The answer says only whether it was right: with repeats allowed, revealing the
// right choice would give away the next visit.
async function answer(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const body = matchedData(req, { locations: ['body'] });
  const result = await playService.answer(code, body, req.user);
  res.status(201).json({
    correct: result.correct,
    points_awarded: result.points_awarded,
    energy_delta: result.energy_delta,
    run: runJson(result.run),
    visit: result.visit,
    reward: result.reward,
  });
}

module.exports = { move, questions, answer };

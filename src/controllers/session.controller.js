const { matchedData } = require('express-validator');
const sessionService = require('../services/session.service');
const { toJson: questionToJson } = require('../utils/question-json');

// The code is what players type. The numeric id and the host's id stay inside.
function toJson(session) {
  return {
    code: session.join_code,
    status: session.status,
    duration_seconds: session.duration_seconds,
    started_at: session.started_at,
    ends_at: session.ends_at,
    created_at: session.created_at,
  };
}

async function create(req, res) {
  const options = matchedData(req, { locations: ['body'] });
  const session = await sessionService.create(req.user, options);
  res.status(201).json(toJson(session));
}

async function get(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { include } = matchedData(req, { locations: ['query'] });

  if (include === 'questions') {
    const { session, questions } = await sessionService.getWithQuestions(code, req.user);
    res.status(200).json({ ...toJson(session), questions: questions.map(questionToJson) });
    return;
  }

  const session = await sessionService.get(code);
  res.status(200).json(toJson(session));
}

async function changeStatus(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { status } = matchedData(req, { locations: ['body'] });
  const session = await sessionService.changeStatus(code, status, req.user);
  res.status(200).json(toJson(session));
}

module.exports = { create, get, changeStatus };

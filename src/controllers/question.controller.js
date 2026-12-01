const { matchedData } = require('express-validator');
const questionService = require('../services/question.service');
const { toJson } = require('../utils/question-json');
const { envelope } = require('../utils/paginate');
const { removeUploaded } = require('../utils/files');

async function list(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const query = matchedData(req, { locations: ['query'] });
  const { rows, count } = await questionService.list(code, req.user, query);
  res.status(200).json(envelope(rows.map(toJson), count, query));
}

async function get(req, res) {
  const { code, questionId } = matchedData(req, { locations: ['params'] });
  const question = await questionService.get(code, questionId, req.user);
  res.status(200).json(toJson(question));
}

async function create(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const question = await questionService.create(code, data, req.user);
  res.status(201).json(toJson(question));
}

async function bulk(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const { questions } = matchedData(req, { locations: ['body'] });
  const created = await questionService.createMany(code, questions, req.user);
  res.status(201).json({ data: created.map(toJson) });
}

async function update(req, res) {
  const { code, questionId } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const question = await questionService.update(code, questionId, changes, req.user);
  res.status(200).json(toJson(question));
}

async function remove(req, res) {
  const { code, questionId } = matchedData(req, { locations: ['params'] });
  await questionService.remove(code, questionId, req.user);
  res.status(204).end();
}


async function uploadPicture(req, res) {
  const { code, questionId } = matchedData(req, { locations: ['params'] });

  try {
    const question = await questionService.setPicture(
      code,
      questionId,
      req.file,
      req.user
    );

    res.status(200).json(toJson(question));
  } catch (error) {
    // The file is already on disk when a rule refuses the request: do not keep it.
    if (req.file) {
      await removeUploaded(`/uploads/pictures/${req.file.filename}`);
    }

    throw error;
  }
}

module.exports = { list, get, create, bulk, update, remove, uploadPicture };

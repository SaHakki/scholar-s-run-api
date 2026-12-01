const { Router } = require('express');
const sessionController = require('../controllers/session.controller');
const playerController = require('../controllers/player.controller');
const runController = require('../controllers/run.controller');
const playController = require('../controllers/play.controller');
const leaderboardController = require('../controllers/leaderboard.controller');
const sessionRules = require('../validators/session.validator');
const playRules = require('../validators/play.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');

const router = Router();

// Sessions: only a host creates and starts a game.
router.post('/', requireUser('HOST'), sessionRules.createRules, validate, sessionController.create);
router.get('/:code', requireUser(), sessionRules.getRules, validate, sessionController.get);
router.patch('/:code', requireUser('HOST'), sessionRules.statusRules, validate, sessionController.changeStatus);

// Players are a part of a session, so their URLs sit under it.
router.post('/:code/players', requireUser(), sessionRules.joinRules, validate, playerController.join);
router.get('/:code/players', requireUser(), sessionRules.codeParam, validate, playerController.list);

// Gameplay: any logged-in account that has a seat in the game (the service checks the seat).
router.post('/:code/runs', requireUser(), playRules.runRules, validate, runController.start);
router.get('/:code/runs/me', requireUser(), playRules.runRules, validate, runController.mine);
router.post('/:code/locations', requireUser(), playRules.moveRules, validate, playController.move);
router.get('/:code/locations/:locationId/questions', requireUser(), playRules.locationQuestionRules, validate, playController.questions);
router.post('/:code/answers', requireUser(), playRules.answerRules, validate, playController.answer);
router.get('/:code/leaderboard', requireUser(), playRules.leaderboardRules, validate, leaderboardController.leaderboard);
router.get('/:code/results', requireUser(), playRules.resultsRules, validate, leaderboardController.results);

module.exports = router;

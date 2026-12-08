// The single place that maps URLs to route files.
const { Router } = require('express');
const currentUser = require('../middlewares/current-user');

const router = Router();

// Hub Contract endpoints: open to everyone, so they come before currentUser.
router.use('/health', require('./health.routes'));
router.use('/game-info', require('./game-info.routes'));
router.use('/results', require('./results.routes'));
router.use(require('./docs.routes'));

// From here on, req.user says who is calling (or null).
router.use(currentUser);

router.use('/auth', require('./auth.routes'));
router.use('/users', require('./user.routes'));

// Mount your modules here, one line each. For example:
router.use('/sessions/:code/questions', require('./question.routes'));
router.use('/sessions', require('./session.routes'));

module.exports = router;

const { Router } = require('express');
const controller = require('../controllers/question.controller');
const rules = require('../validators/question.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');
const uploadPicture = require('../middlewares/upload-picture');

// mergeParams lets this file see :code from the URL it is mounted under.
const router = Router({ mergeParams: true });

router.use(requireUser('HOST'));   // every endpoint in this file is for hosts

router.get('/', rules.listRules, validate, controller.list);
router.post('/', rules.createRules, validate, controller.create);
router.post('/bulk', rules.bulkRules, validate, controller.bulk);
router.get('/:questionId', rules.getRules, validate, controller.get);
router.put('/:questionId', rules.updateRules, validate, controller.update);
router.delete('/:questionId', rules.deleteRules, validate, controller.remove);
// Order: guard, validate the URL, THEN receive the file, then the controller.
router.put('/:questionId/cover', rules.pictureRules, validate, uploadPicture, controller.uploadPicture);

module.exports = router;

// Receives ONE picture in the multipart form field "cover".
// Rules that a validator cannot check, because a file is not JSON:
//   only PNG or JPEG, at most 1 MB, and a file name THE SERVER chooses (never the client's).
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { badRequest, AppError } = require('../errors/app-error');

const TYPES = { 'image/png': '.png', 'image/jpeg': '.jpg' };

const storage = multer.diskStorage({
  destination: path.join(__dirname, '..', '..', 'uploads', 'pictures'),
  filename: (req, file, cb) =>
    cb(null, `question-${req.params.questionId}-${crypto.randomUUID()}${TYPES[file.mimetype]}`),
});

const upload = multer({
  storage,
  limits: { fileSize: 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (TYPES[file.mimetype]) return cb(null, true);
    return cb(badRequest('INVALID_FILE_TYPE', 'picture must be a PNG or JPEG image'));
  },
}).single('cover');

// multer reports problems through a callback; we turn them into our own error format.
function uploadPicture(req, res, next) {
  upload(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError(413, 'FILE_TOO_LARGE', 'picture must be at most 1 MB'));
      }
      return next(badRequest('INVALID_UPLOAD', 'send one picture in the form field "cover"'));
    }
    if (error) return next(error);
    if (!req.file) {
      return next(badRequest('PICTURE_REQUIRED', 'send one picture in the form field "cover"'));
    }
    return next();
  });
}

module.exports = uploadPicture;

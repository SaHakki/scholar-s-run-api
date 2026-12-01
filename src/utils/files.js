const fs = require('fs/promises');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const UPLOADS = path.resolve(ROOT, 'uploads');

// Deletes a file we stored earlier, given its URL path (/uploads/pictures/x.png).
// Best effort: a file that is already gone is not an error.
async function removeUploaded(urlPath) {
  if (!urlPath || !urlPath.startsWith('/uploads/')) return;

  const relativePath = urlPath.slice('/uploads/'.length);
  const full = path.resolve(UPLOADS, relativePath);
  const relative = path.relative(UPLOADS, full);

  // Reject paths outside uploads/.
  if (
    !relative ||
    relative === '..' ||
    relative.startsWith(`..${path.sep}`) ||
    path.isAbsolute(relative)
  ) {
    return;
  }

  try {
    await fs.unlink(full);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
}

module.exports = { removeUploaded };



const multer = require('multer');
const { createStorage } = require('../config/cloudinary');

// Configure Cloudinary storage for verification document uploads
const storage = createStorage('verifications', ['pdf', 'jpg', 'jpeg', 'png']);

const fileFilter = (req, file, cb) => {
  // Allow common document and image types
  const allowedTypes = /pdf|jpeg|jpg|png/;
  const mimetype = allowedTypes.test(file.mimetype);
  
  if (mimetype) {
    return cb(null, true);
  } else {
    cb(new Error('Only PDF and image files are allowed!'), false);
  }
};

const uploadDocument = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: fileFilter
});

module.exports = uploadDocument;

const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');
const path = require('path');

// Configure Cloudinary with environment variables
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});

// Generic storage configuration builder
const createStorage = (folderName, allowedFormats = ['jpg', 'png', 'jpeg', 'pdf', 'mp4', 'mp3']) => {
  return new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
      folder: `agriconnect/${folderName}`,
      allowed_formats: allowedFormats,
      // Use original filename
      public_id: (req, file) => {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const name = path.parse(file.originalname).name;
        // Strip out non-alphanumeric characters for safety
        return `${name.replace(/[^a-zA-Z0-9]/g, '')}-${uniqueSuffix}`;
      },
    },
  });
};

module.exports = {
  cloudinary,
  createStorage
};

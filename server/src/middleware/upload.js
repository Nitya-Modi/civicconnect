import multer from 'multer';
import path from 'path';
import crypto from 'crypto';
import AppError from '../utils/AppError.js';

const storage = multer.diskStorage({
  destination: 'uploads',
  filename: (_req, file, cb) =>
    cb(null, `${crypto.randomBytes(8).toString('hex')}${path.extname(file.originalname).toLowerCase()}`),
});

export default multer({
  storage,
  limits: { fileSize: 4 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    /^image\/(jpeg|png|webp)$/.test(file.mimetype)
      ? cb(null, true)
      : cb(new AppError(400, 'Only JPG, PNG or WebP images are allowed')),
});

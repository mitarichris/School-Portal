import multer from 'multer';
import path from 'path';
import { v2 as cloudinary } from 'cloudinary';
import { Request, Response, NextFunction } from 'express';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace Multer {
      interface File {
        storedUrl?: string;
      }
    }
  }
}

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

const storage = multer.memoryStorage();

const fileFilter = (_req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const allowed = /\.(pdf|doc|docx|xls|xlsx|ppt|pptx|txt|csv|jpg|jpeg|png|gif|zip|rar)$/i;
  if (allowed.test(path.extname(file.originalname))) {
    cb(null, true);
  } else {
    cb(new Error('Only PDF, documents, images, and archives are allowed'));
  }
};

const multerUpload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter,
});

const uploadToCloudinary = (req: Request, res: Response, next: NextFunction) => {
  const file = req.file;
  if (!file) return next();
  const stream = cloudinary.uploader.upload_stream(
    { folder: 'schoolhub', resource_type: 'auto' },
    (error, result) => {
      if (error || !result) return next(error || new Error('File upload failed'));
      file.storedUrl = result.secure_url;
      next();
    }
  );
  stream.end(file.buffer);
};

export const upload = {
  single(fieldName: string) {
    return (req: Request, res: Response, next: NextFunction) => {
      multerUpload.single(fieldName)(req, res, (err: any) => {
        if (err) return next(err);
        uploadToCloudinary(req, res, next);
      });
    };
  },
};

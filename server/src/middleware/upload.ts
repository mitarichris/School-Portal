import multer from 'multer';
import path from 'path';
import type { UploadApiResponse } from 'cloudinary';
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

let cloudinaryPromise: Promise<typeof import('cloudinary')['v2']> | null = null;

const getCloudinary = () => {
  if (!cloudinaryPromise) {
    cloudinaryPromise = import('cloudinary').then(({ v2 }) => {
      const url = process.env.CLOUDINARY_URL || '';
      const match = url.match(/^cloudinary:\/\/(\d+):([^@]+)@(.+)$/);
      if (!match) {
        throw new Error('CLOUDINARY_URL is not configured. It must look like cloudinary://<api_key>:<api_secret>@<cloud_name>');
      }
      v2.config({ api_key: match[1], api_secret: match[2], cloud_name: match[3], secure: true });
      return v2;
    });
  }
  return cloudinaryPromise;
};

const uploadToCloudinary = async (req: Request, _res: Response, next: NextFunction) => {
  const file = req.file;
  if (!file) return next();
  try {
    const cloudinary = await getCloudinary();
    const result = await new Promise<UploadApiResponse>((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: 'schoolhub', resource_type: 'auto' },
        (error?: Error | null, res?: UploadApiResponse | null) => (error || !res ? reject(error ?? new Error('File upload failed')) : resolve(res))
      ).end(file.buffer);
    });
    file.storedUrl = result.secure_url;
    next();
  } catch (err) {
    next(err);
  }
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

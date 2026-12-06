import multer from "multer";

const allowedAudioTypes = new Set([
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/x-m4a",
  "audio/m4a",
  "audio/aac",
  "video/webm",
]);

export default multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024,
    files: 1,
  },
  fileFilter(req, file, cb) {
    if (allowedAudioTypes.has(file.mimetype)) return cb(null, true);
    const error = new Error("Only audio files are allowed");
    error.status = 400;
    return cb(error);
  },
});

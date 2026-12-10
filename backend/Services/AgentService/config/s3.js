import { S3Client } from "@aws-sdk/client-s3";

// In production ECS the task role provides credentials automatically.
// Static env keys are only used as a local-development fallback.
const credentials =
  process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_KEY
    ? {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_KEY,
      }
    : undefined;

export const s3 = new S3Client({
  region: process.env.AWS_REGION,
  ...(credentials ? { credentials } : {}),
});

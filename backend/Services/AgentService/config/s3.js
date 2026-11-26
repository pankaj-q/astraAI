import { S3Client } from "@aws-sdk/client-s3";

const client = new S3Client({ 
    region: process.env.AWS_REGION,
    credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        accessSecretkey: process.env.AWS_SECRET_KEY

    }

 });

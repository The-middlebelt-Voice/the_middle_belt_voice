import { S3Client } from "@aws-sdk/client-s3";

const region = process.env.AWS_REGION;
const bucket = process.env.AWS_S3_BUCKET;

if (!region || !bucket) {
  throw new Error(
    "AWS_REGION and AWS_S3_BUCKET must be configured",
  );
}

export const s3Client = new S3Client({
  region,
});

export const s3Bucket = bucket;
#!/usr/bin/env tsx
import "dotenv/config";
import { HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { env } from "../src/config/env.js";
import { sequelize } from "../src/database/sequelize.js";
import { MediaAsset } from "../src/models/media-asset.js";
import { Article } from "../src/models/article.js";
import { MagazineEdition } from "../src/models/magazine-edition.js";

function buildS3Client() {
  return new S3Client({
    ...(env.S3_ENDPOINT ? { endpoint: env.S3_ENDPOINT } : {}),
    region: env.S3_REGION ?? "us-east-1",
    credentials:
      env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
        ? {
            accessKeyId: env.S3_ACCESS_KEY_ID,
            secretAccessKey: env.S3_SECRET_ACCESS_KEY,
          }
        : undefined,
    forcePathStyle: Boolean(env.S3_ENDPOINT),
  });
}

async function main() {
  const fix = process.argv.includes("--fix");
  if (fix) {
    console.log("⚠️  --fix flag provided but this script is READ-ONLY by default. No deletions will be performed.");
  }

  if (!env.S3_BUCKET) {
    console.error("S3_BUCKET is not configured. Cannot audit S3 objects.");
    process.exit(1);
  }

  await sequelize.authenticate();
  const client = buildS3Client();
  const assets = await MediaAsset.findAll({ order: [["createdAt", "ASC"]] });
  console.log(`Found ${assets.length} media asset(s). Checking against s3://${env.S3_BUCKET}/`);

  const missing: any[] = [];
  for (const asset of assets) {
    try {
      await client.send(
        new HeadObjectCommand({ Bucket: env.S3_BUCKET, Key: asset.objectKey }),
      );
      console.log(`OK   ${asset.id} -> ${asset.objectKey}`);
    } catch (error: any) {
      const status = error?.$metadata?.httpStatusCode;
      const name = error?.name;
      console.log(`MISS ${asset.id} -> ${asset.objectKey} (${name || status || "error"})`);
      const refs: string[] = [];
      const article = await Article.findOne({ where: { featuredMediaId: asset.id }, attributes: ["id", "slug", "title"] });
      if (article) refs.push(`article:${article.slug || article.id}`);
      const magCover = await MagazineEdition.findOne({ where: { coverMediaId: asset.id }, attributes: ["id", "slug", "title"] });
      if (magCover) refs.push(`magazine-cover:${magCover.slug || magCover.id}`);
      const magFile = await MagazineEdition.findOne({ where: { fileMediaId: asset.id }, attributes: ["id", "slug", "title"] });
      if (magFile) refs.push(`magazine-file:${magFile.slug || magFile.id}`);
      missing.push({
        id: asset.id,
        key: asset.objectKey,
        storageProvider: asset.storageProvider,
        bucket: asset.bucket,
        references: refs.length > 0 ? refs : ["none"],
      });
    }
  }

  console.log("\n=== MISSING SUMMARY ===");
  if (missing.length === 0) {
    console.log("All media assets exist in S3.");
  } else {
    for (const m of missing) {
      console.log(JSON.stringify(m));
    }
    console.log(`\nTotal missing: ${missing.length}. No changes made (READ-ONLY).`);
  }
  await sequelize.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

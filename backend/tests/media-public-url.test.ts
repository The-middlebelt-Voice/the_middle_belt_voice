import { Readable } from "node:stream";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { resolvePublicMediaUrl } from "../src/media/public-url.js";
import { setStorageAdapter } from "../src/media/storage.js";

const adapter = {
  providerName: "s3",
  bucketName: "test",
  put: async () => {},
  delete: async () => {},
  read: async () => ({
    stream: Readable.from([]),
    contentLength: 0,
    contentType: null,
  }),
  getSignedUrl: async () => null,
  getPublicUrl: (objectKey: string) =>
    `https://media.example.com/${objectKey}`,
};

describe("resolvePublicMediaUrl", () => {
  beforeEach(() => {
    setStorageAdapter(adapter);
  });

  afterEach(() => {
    setStorageAdapter(undefined as never);
  });

  it("never exposes a URL for private media", () => {
    expect(
      resolvePublicMediaUrl({
        objectKey: "images/one/file.jpg",
        visibility: "private",
        publicUrl: "https://media.example.com/images/one/file.jpg",
      }),
    ).toBeNull();
  });

  it("keeps a valid stored public URL", () => {
    expect(
      resolvePublicMediaUrl({
        objectKey: "images/one/file.jpg",
        visibility: "public",
        publicUrl: "https://cdn.example.com/file.jpg",
      }),
    ).toBe("https://cdn.example.com/file.jpg");
  });

  it("re-derives a stale loopback URL from active storage", () => {
    expect(
      resolvePublicMediaUrl({
        objectKey: "images/one/file.jpg",
        visibility: "public",
        publicUrl: "http://localhost:4000/api/media/images/one/file.jpg",
      }),
    ).toBe("https://media.example.com/images/one/file.jpg");
  });

  it("re-derives a malformed stored URL from active storage", () => {
    expect(
      resolvePublicMediaUrl({
        objectKey: "documents/two/file.pdf",
        visibility: "public",
        publicUrl: "not a url",
      }),
    ).toBe("https://media.example.com/documents/two/file.pdf");
  });

  it("keeps unset public URLs unset", () => {
    expect(
      resolvePublicMediaUrl({
        objectKey: "images/one/file.jpg",
        visibility: "public",
        publicUrl: null,
      }),
    ).toBeNull();
  });
});

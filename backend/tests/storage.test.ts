import { describe, expect, it, beforeEach } from "vitest";
import { getStorageAdapter, setStorageAdapter } from "../src/media/storage.js";

describe("storage selection", () => {
  beforeEach(() => {
    setStorageAdapter(undefined as any);
  });

  it("can be overridden for tests", () => {
    const mock: any = {
      providerName: "s3",
      bucketName: "test",
      put: async () => {},
      delete: async () => {},
      getSignedUrl: async () => null,
      getPublicUrl: () => "https://example.com/x",
    };
    setStorageAdapter(mock);
    expect(getStorageAdapter()).toBe(mock);
  });
});

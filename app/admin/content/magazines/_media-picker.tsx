"use client";

import { useState } from "react";
import { adminApi, readCsrfToken, type AdminMediaAsset } from "@/lib/admin-api";

interface MediaPickerProps {
  value: string | null;
  onChange: (value: string | null) => void;
  label?: string;
}

export function MediaPicker({ value, onChange, label = "Media" }: MediaPickerProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setIsUploading(true);
    const csrfToken = readCsrfToken();
    if (!csrfToken) {
      setError("Session expired. Please sign in again.");
      setIsUploading(false);
      e.target.value = "";
      return;
    }
    try {
      const asset = await adminApi.uploadMedia(file, { visibility: "public" }, csrfToken);
      onChange(asset.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  }

  return (
    <div>
      <label className="mb-1.5 block text-xs font-semibold text-stone-700">
        {label}
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex cursor-pointer items-center rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition hover:bg-stone-50">
          {isUploading ? "Uploading…" : "Upload media"}
          <input
            type="file"
            accept="image/*,.pdf,.doc,.docx"
            onChange={handleUpload}
            disabled={isUploading}
            className="hidden"
          />
        </label>
        {value ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-600 hover:bg-stone-50"
          >
            Remove
          </button>
        ) : null}
      </div>
      {value ? <p className="mt-1 text-xs text-stone-500">Media ID: {value}</p> : null}
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}

"use client";

import { useState } from "react";
import { type AdminMediaAsset } from "@/lib/admin-api";
import { MediaUploader } from "@/components/ui/media-uploader";

interface MediaPickerProps {
  /** Current magazine media asset ID (if already saved). Display-only; upload replaces it. */
  value: string | null;
  onChange: (value: string | null) => void;
  label?: string;
}

/**
 * MediaPicker for magazine editors.
 *
 * Wraps MediaUploader and maps between the asset-ID model used by the
 * magazine API and the AdminMediaAsset objects used by MediaUploader.
 *
 * Supports multiple={true} so the admin can upload up to 20 files in one
 * operation. The first successfully uploaded asset is used as the magazine
 * media ID (cover image or PDF file). Additional uploaded assets are stored
 * in the media library.
 */
export function MediaPicker({ value, onChange, label = "Media" }: MediaPickerProps) {
  const [uploadedAsset, setUploadedAsset] = useState<AdminMediaAsset | null>(null);

  function handleChange(asset: AdminMediaAsset | null) {
    setUploadedAsset(asset);
    onChange(asset?.id ?? null);
  }

  function handleBatchChange(assets: AdminMediaAsset[]) {
    if (assets.length === 0) return;
    const primary = assets[0];
    setUploadedAsset(primary);
    onChange(primary.id);
  }

  return (
    <div className="space-y-2">
      {/* Show existing saved asset ID when no new upload has been made */}
      {value && !uploadedAsset ? (
        <div className="flex items-center justify-between rounded-lg border border-line bg-mist/60 px-3 py-2 text-sm">
          <span className="truncate text-xs text-slate-muted">
            Current media ID: {value}
          </span>
          <button
            type="button"
            onClick={() => onChange(null)}
            className="ml-3 shrink-0 text-xs font-medium text-red-600 hover:underline"
          >
            Remove
          </button>
        </div>
      ) : null}
      <MediaUploader
        value={uploadedAsset}
        onChange={handleChange}
        onBatchChange={handleBatchChange}
        multiple={true}
        visibility="public"
        accept="any"
        label={value && !uploadedAsset ? `${label} — upload to replace` : label}
        hint="The first uploaded file is used as the magazine media. Up to 20 files can be uploaded to the media library in one operation."
      />
    </div>
  );
}

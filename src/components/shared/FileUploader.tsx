"use client";

import { Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import type { FileUploaderProps } from "@/types/ui";

export function FileUploader({
  id,
  label,
  accept,
  maxSizeBytes,
  currentPreviewUrl,
  error,
  onFileSelect,
  hidePreview = false,
}: FileUploaderProps) {
  const [preview, setPreview] = useState<string | null>(currentPreviewUrl ?? null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
      }
    };
  }, []);

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      onFileSelect(null);
      return;
    }

    const acceptedTypes = accept.split(",").map((type) => type.trim());
    if (!acceptedTypes.includes(file.type)) {
      setLocalError("Unsupported file type.");
      setFileName(null);
      event.target.value = "";
      return;
    }

    if (file.size > maxSizeBytes) {
      setLocalError(`File is too large. Max size is ${Math.round(maxSizeBytes / (1024 * 1024))}MB.`);
      setFileName(null);
      event.target.value = "";
      return;
    }

    setLocalError(null);
    setFileName(file.name);

    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    objectUrlRef.current = url;
    setPreview(url);
    onFileSelect(file);
  }

  const combinedError = error ?? localError ?? undefined;

  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-body-sm font-medium text-ink">{label}</span>
      <div className="flex items-center gap-4">
        {hidePreview ? null : (
          <span className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-sm border border-hairline bg-surface">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- arbitrary user-uploaded logo, not an optimizable static asset
              <img src={preview} alt="" className="h-full w-full object-contain" />
            ) : (
              <Upload aria-hidden="true" className="h-5 w-5 text-steel" />
            )}
          </span>
        )}
        <div className="flex flex-col gap-1">
          <label
            htmlFor={id}
            className="cursor-pointer self-start rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
          >
            Choose file
            <input
              id={id}
              type="file"
              accept={accept}
              onChange={handleChange}
              aria-describedby={combinedError ? `${id}-error` : undefined}
              className="sr-only"
            />
          </label>
          {fileName ? <span className="text-body-sm text-steel">{fileName}</span> : null}
        </div>
      </div>
      {combinedError ? (
        <p id={`${id}-error`} role="alert" className="text-caption text-danger-text">
          {combinedError}
        </p>
      ) : null}
    </div>
  );
}

"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import { uploadEmployeeDocument } from "@/actions/documents";
import { FileUploader } from "@/components/shared/FileUploader";
import { FormField } from "@/components/shared/FormField";
import { Select } from "@/components/shared/Select";
import { ACCEPTED_DOCUMENT_ACCEPT_ATTR, DOCUMENT_CATEGORY_LABELS, MAX_DOCUMENT_FILE_BYTES } from "@/constants";
import type { DocumentCategory } from "@/enums";
import type { DocumentUploadDialogProps } from "@/types/document";

const CATEGORY_OPTIONS = (Object.entries(DOCUMENT_CATEGORY_LABELS) as [DocumentCategory, string][]).map(
  ([value, label]) => ({ value, label }),
);

export function DocumentUploadDialog({ open, employeeId, onClose, onUploaded }: DocumentUploadDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  const [category, setCategory] = useState<DocumentCategory>("OTHER");
  const [description, setDescription] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploaderKey, setUploaderKey] = useState(0);

  useEffect(() => {
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (open && !dialogEl.open) {
      setCategory("OTHER");
      setDescription("");
      setFile(null);
      setFileError(null);
      setUploaderKey((key) => key + 1);
      dialogEl.showModal();
    } else if (!open && dialogEl.open) {
      dialogEl.close();
    }
  }, [open]);

  async function handleSubmit() {
    if (!file) {
      setFileError("Please choose a file to upload.");
      return;
    }

    setIsUploading(true);
    const formData = new FormData();
    formData.set("file", file);
    formData.set("category", category);
    formData.set("description", description);
    const result = await uploadEmployeeDocument(employeeId, formData);
    setIsUploading(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Document uploaded.");
    onUploaded();
  }

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      aria-labelledby={titleId}
      className="fixed inset-0 m-auto max-h-[90vh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-none border border-hairline bg-canvas p-0 shadow-xl backdrop:bg-ink/40"
    >
      <div className="relative p-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-sm text-steel hover:bg-surface hover:text-ink"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
        <h2 id={titleId} className="pr-8 text-heading-5 text-ink">
          Upload document
        </h2>

        <div className="mt-4 flex flex-col gap-4">
          <FormField label="Category" htmlFor="document-category">
            <Select id="document-category" value={category} onChange={setCategory} options={CATEGORY_OPTIONS} />
          </FormField>

          <FormField label="Description" htmlFor="document-description">
            <textarea
              id="document-description"
              rows={2}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className="w-full rounded-none border border-hairline-strong bg-canvas px-3 py-2 text-body-md text-ink"
            />
          </FormField>

          <FileUploader
            key={uploaderKey}
            id="document-file"
            label="File"
            accept={ACCEPTED_DOCUMENT_ACCEPT_ATTR}
            maxSizeBytes={MAX_DOCUMENT_FILE_BYTES}
            error={fileError ?? undefined}
            onFileSelect={(selected) => {
              setFile(selected);
              setFileError(null);
            }}
            hidePreview
          />

          <div className="mt-2 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded-sm border border-hairline-strong px-4 py-2 text-button-md text-ink"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isUploading}
              className="rounded-sm bg-brand-green px-4 py-2 text-button-md text-on-primary disabled:opacity-60"
            >
              {isUploading ? "Uploading…" : "Upload"}
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}

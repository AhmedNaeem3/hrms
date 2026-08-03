"use client";

import { useState } from "react";
import { toast } from "sonner";

import { uploadEmployeeAvatar } from "@/actions/employees";
import { EmployeeAvatar } from "@/components/shared/EmployeeAvatar";
import { FileUploader } from "@/components/shared/FileUploader";
import { ACCEPTED_AVATAR_ACCEPT_ATTR, MAX_AVATAR_FILE_BYTES } from "@/constants";
import type { EmployeeAvatarUploaderProps } from "@/types/employee";

export function EmployeeAvatarUploader({
  employeeId,
  firstName,
  lastName,
  avatarUrl,
  onUploaded,
}: EmployeeAvatarUploaderProps) {
  const [preview, setPreview] = useState<string | null>(avatarUrl);
  const [isUploading, setIsUploading] = useState(false);

  async function handleFileSelect(file: File | null) {
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.set("avatar", file);
    const result = await uploadEmployeeAvatar(employeeId, formData);
    setIsUploading(false);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    setPreview(URL.createObjectURL(file));
    toast.success("Photo updated.");
    onUploaded();
  }

  return (
    <div className="flex items-center gap-4">
      <EmployeeAvatar avatarUrl={preview} firstName={firstName} lastName={lastName} size="lg" />
      <FileUploader
        id="employee-avatar"
        label="Photo"
        accept={ACCEPTED_AVATAR_ACCEPT_ATTR}
        maxSizeBytes={MAX_AVATAR_FILE_BYTES}
        currentPreviewUrl={preview}
        onFileSelect={handleFileSelect}
        hidePreview
      />
      {isUploading ? <p className="text-body-sm text-steel">Uploading…</p> : null}
    </div>
  );
}

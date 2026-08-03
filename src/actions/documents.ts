"use server";

import { revalidatePath } from "next/cache";

import { ACCEPTED_DOCUMENT_MIME_TYPES, DOCUMENT_SIGNED_URL_EXPIRY_SECONDS, MAX_DOCUMENT_FILE_BYTES } from "@/constants";
import { recordAuditLog } from "@/lib/audit/log";
import { getCurrentEmployeeId } from "@/lib/auth/get-current-employee";
import { requireOrganizationMembership } from "@/lib/auth/guards";
import { PRIVATE_STORAGE_BUCKET } from "@/lib/storage/bucket";
import { buildEmployeeDocumentStoragePath } from "@/lib/storage/documents";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ActionResult } from "@/types/actions";
import type { EmployeeDocumentListItem, EmployeeDocumentRow } from "@/types/document";
import { canManageEmployees } from "@/utils/permissions";
import { documentUploadSchema } from "@/utils/validations";

function peopleProfilePath(employeeId: string): string {
  return `/people/${employeeId}`;
}

export async function listEmployeeDocumentsAction(
  employeeId: string,
): Promise<ActionResult<EmployeeDocumentListItem[]>> {
  const { user, membership } = await requireOrganizationMembership();

  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  const supabase = await createSupabaseServerClient();

  const { data, error } = await supabase
    .from("employee_documents")
    .select("*")
    .eq("organization_id", membership.organizationId)
    .eq("employee_id", employeeId)
    .order("uploaded_at", { ascending: false })
    .overrideTypes<EmployeeDocumentRow[], { merge: false }>();

  if (error) {
    return { success: false, message: "Could not load documents. Please try again." };
  }

  const uploaderIds = [...new Set((data ?? []).map((d) => d.uploaded_by).filter((v): v is string => v !== null))];
  const uploaderNames = new Map<string, string>();

  if (uploaderIds.length > 0) {
    const { data: uploaderRows } = await supabase
      .from("employees")
      .select("id, first_name, last_name")
      .eq("organization_id", membership.organizationId)
      .in("id", uploaderIds)
      .overrideTypes<{ id: string; first_name: string; last_name: string }[], { merge: false }>();

    for (const row of uploaderRows ?? []) {
      uploaderNames.set(row.id, `${row.first_name} ${row.last_name}`);
    }
  }

  const canManageAll = canManageEmployees(membership.role);

  return {
    success: true,
    data: (data ?? []).map((row) => ({
      id: row.id,
      category: row.category,
      originalFilename: row.original_filename,
      mimeType: row.mime_type,
      fileSize: row.file_size,
      uploadedByName: row.uploaded_by ? (uploaderNames.get(row.uploaded_by) ?? "Unknown") : "Unknown",
      uploadedAt: row.uploaded_at,
      description: row.description,
      canDelete: canManageAll || (row.uploaded_by !== null && row.uploaded_by === viewerEmployeeId),
    })),
  };
}

export async function uploadEmployeeDocument(employeeId: string, formData: FormData): Promise<ActionResult<{ id: string }>> {
  const { user, membership } = await requireOrganizationMembership();

  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  const isSelf = viewerEmployeeId === employeeId;
  if (!isSelf && !canManageEmployees(membership.role)) {
    return { success: false, message: "You do not have permission to upload documents for this employee." };
  }

  const parsed = documentUploadSchema.safeParse({
    category: formData.get("category"),
    description: formData.get("description"),
  });
  if (!parsed.success) {
    return { success: false, message: "Please check the fields below.", fieldErrors: parsed.error.flatten().fieldErrors };
  }

  const file = formData.get("file");

  if (!(file instanceof File) || file.size === 0) {
    return { success: false, message: "No file was provided." };
  }

  if (!ACCEPTED_DOCUMENT_MIME_TYPES.includes(file.type as (typeof ACCEPTED_DOCUMENT_MIME_TYPES)[number])) {
    return { success: false, message: "Unsupported file type. Use PNG, JPEG, or PDF." };
  }

  if (file.size > MAX_DOCUMENT_FILE_BYTES) {
    return { success: false, message: "File is too large. Max size is 10MB." };
  }

  const supabase = await createSupabaseServerClient();

  const { data: employee, error: employeeError } = await supabase
    .from("employees")
    .select("id")
    .eq("id", employeeId)
    .eq("organization_id", membership.organizationId)
    .is("deleted_at", null)
    .single();

  if (employeeError || !employee) {
    return { success: false, message: "Employee not found." };
  }

  const documentId = crypto.randomUUID();
  const path = buildEmployeeDocumentStoragePath(membership.organizationId, employeeId, documentId, file.name);

  const { error: uploadError } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (uploadError) {
    return { success: false, message: "Could not upload document. Please try again." };
  }

  const { data: document, error: insertError } = await supabase
    .from("employee_documents")
    .insert({
      id: documentId,
      organization_id: membership.organizationId,
      employee_id: employeeId,
      category: parsed.data.category,
      original_filename: file.name,
      storage_path: path,
      mime_type: file.type,
      file_size: file.size,
      uploaded_by: viewerEmployeeId,
      description: parsed.data.description,
    })
    .select("id")
    .single();

  if (insertError || !document) {
    await supabase.storage.from(PRIVATE_STORAGE_BUCKET).remove([path]);
    return { success: false, message: "Could not save the document. Please try again." };
  }

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "employee_document.upload",
    entityType: "employee_document",
    entityId: document.id,
    afterValues: {
      employee_id: employeeId,
      category: parsed.data.category,
      original_filename: file.name,
      mime_type: file.type,
      file_size: file.size,
    },
  });

  revalidatePath(peopleProfilePath(employeeId));

  return { success: true, data: { id: document.id } };
}

export async function deleteEmployeeDocument(documentId: string): Promise<ActionResult> {
  const { user, membership } = await requireOrganizationMembership();

  const viewerEmployeeId = await getCurrentEmployeeId(membership.organizationId, user.id);
  const supabase = await createSupabaseServerClient();

  const { data: document, error: documentError } = await supabase
    .from("employee_documents")
    .select("employee_id, uploaded_by, storage_path, original_filename, category")
    .eq("id", documentId)
    .eq("organization_id", membership.organizationId)
    .single();

  if (documentError || !document) {
    return { success: false, message: "Document not found." };
  }

  const isUploader = document.uploaded_by !== null && document.uploaded_by === viewerEmployeeId;
  if (!isUploader && !canManageEmployees(membership.role)) {
    return { success: false, message: "You do not have permission to delete this document." };
  }

  const { error: deleteError } = await supabase.from("employee_documents").delete().eq("id", documentId);

  if (deleteError) {
    return { success: false, message: "Could not delete document. Please try again." };
  }

  await supabase.storage.from(PRIVATE_STORAGE_BUCKET).remove([document.storage_path]);

  await recordAuditLog({
    organizationId: membership.organizationId,
    actorUserId: user.id,
    action: "employee_document.delete",
    entityType: "employee_document",
    entityId: documentId,
    beforeValues: {
      employee_id: document.employee_id,
      category: document.category,
      original_filename: document.original_filename,
    },
  });

  revalidatePath(peopleProfilePath(document.employee_id));

  return { success: true };
}

export async function getEmployeeDocumentDownloadUrlAction(documentId: string): Promise<ActionResult<{ url: string }>> {
  const { membership } = await requireOrganizationMembership();

  const supabase = await createSupabaseServerClient();

  const { data: document, error } = await supabase
    .from("employee_documents")
    .select("storage_path")
    .eq("id", documentId)
    .eq("organization_id", membership.organizationId)
    .maybeSingle();

  if (error || !document) {
    return { success: false, message: "Document not found." };
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(PRIVATE_STORAGE_BUCKET)
    .createSignedUrl(document.storage_path, DOCUMENT_SIGNED_URL_EXPIRY_SECONDS);

  if (signError || !signed) {
    return { success: false, message: "Could not generate a download link. Please try again." };
  }

  return { success: true, data: { url: signed.signedUrl } };
}

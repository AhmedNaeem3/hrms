"use client";

import { Download, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { deleteEmployeeDocument, getEmployeeDocumentDownloadUrlAction, listEmployeeDocumentsAction } from "@/actions/documents";
import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { DataTable } from "@/components/shared/DataTable";
import { DOCUMENT_CATEGORY_LABELS } from "@/constants";
import type { EmployeeDocumentListItem, EmployeeDocumentsTabProps } from "@/types/document";
import type { DataTableColumn } from "@/types/ui";

import { DocumentUploadDialog } from "./DocumentUploadDialog";

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function EmployeeDocumentsTab({ employeeId }: EmployeeDocumentsTabProps) {
  const [documents, setDocuments] = useState<EmployeeDocumentListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<EmployeeDocumentListItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const load = useCallback(async () => {
    setIsLoading(true);
    try {
      const result = await listEmployeeDocumentsAction(employeeId);
      if (result.success && result.data) {
        setDocuments(result.data);
      }
    } finally {
      setIsLoading(false);
    }
  }, [employeeId]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function handleDownload(documentId: string) {
    const result = await getEmployeeDocumentDownloadUrlAction(documentId);
    if (!result.success) {
      toast.error(result.message);
      return;
    }
    window.open(result.data?.url, "_blank", "noopener,noreferrer");
  }

  async function handleDeleteConfirm() {
    if (!pendingDelete) return;

    setIsDeleting(true);
    const result = await deleteEmployeeDocument(pendingDelete.id);
    setIsDeleting(false);
    setPendingDelete(null);

    if (!result.success) {
      toast.error(result.message);
      return;
    }

    toast.success("Document deleted.");
    load();
  }

  const columns: DataTableColumn<EmployeeDocumentListItem>[] = [
    { key: "filename", header: "File", render: (row) => row.originalFilename },
    { key: "category", header: "Category", render: (row) => DOCUMENT_CATEGORY_LABELS[row.category] },
    { key: "size", header: "Size", render: (row) => formatFileSize(row.fileSize) },
    { key: "uploadedBy", header: "Uploaded by", render: (row) => row.uploadedByName },
    { key: "uploadedAt", header: "Uploaded", render: (row) => new Date(row.uploadedAt).toLocaleDateString() },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      cellClassName: "text-right",
      render: (row) => (
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => handleDownload(row.id)}
            aria-label={`Download ${row.originalFilename}`}
            className="flex h-8 w-8 items-center justify-center rounded-sm text-ink hover:bg-surface"
          >
            <Download aria-hidden="true" className="h-4 w-4" />
          </button>
          {row.canDelete ? (
            <button
              type="button"
              onClick={() => setPendingDelete(row)}
              aria-label={`Delete ${row.originalFilename}`}
              className="flex h-8 w-8 items-center justify-center rounded-sm text-danger-text hover:bg-surface"
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
            </button>
          ) : null}
        </div>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsUploadOpen(true)}
          className="h-10 rounded-sm bg-brand-green px-4 text-button-md text-on-primary"
        >
          Upload document
        </button>
      </div>

      <DataTable
        columns={columns}
        rows={documents}
        getRowKey={(row) => row.id}
        emptyMessage="No documents uploaded yet."
        isLoading={isLoading}
      />

      <DocumentUploadDialog
        open={isUploadOpen}
        employeeId={employeeId}
        onClose={() => setIsUploadOpen(false)}
        onUploaded={() => {
          setIsUploadOpen(false);
          load();
        }}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete document?"
        description={`"${pendingDelete?.originalFilename}" will be permanently deleted.`}
        confirmLabel="Delete"
        tone="danger"
        isConfirming={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}

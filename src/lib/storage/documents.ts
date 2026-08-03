import "server-only";

function sanitizeFilename(filename: string): string {
  return filename.trim().toLowerCase().replace(/[^a-z0-9.]+/g, "-");
}

export function buildEmployeeDocumentStoragePath(
  organizationId: string,
  employeeId: string,
  documentId: string,
  filename: string,
): string {
  return `organizations/${organizationId}/employees/${employeeId}/documents/${documentId}-${sanitizeFilename(filename)}`;
}

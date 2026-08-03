import "server-only";

function sanitizeFilename(filename: string): string {
  return filename.trim().toLowerCase().replace(/[^a-z0-9.]+/g, "-");
}

export function buildLeaveAttachmentStoragePath(
  organizationId: string,
  employeeId: string,
  leaveRequestId: string,
  filename: string,
): string {
  return `organizations/${organizationId}/employees/${employeeId}/leave-requests/${leaveRequestId}/${Date.now()}-${sanitizeFilename(filename)}`;
}

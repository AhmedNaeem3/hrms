import { notFound, redirect } from "next/navigation";

import { getTaskProjectIdAction } from "@/actions/tasks";

export default async function TaskRedirectorPage({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  const result = await getTaskProjectIdAction(taskId);

  if (!result.success || !result.data) {
    notFound();
  }

  redirect(`/projects/${result.data.projectId}?task=${taskId}`);
}

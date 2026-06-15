/**
 * Client helpers for the per-user task-completion API (/api/tasks/complete).
 *
 * Completion state is persisted server-side in Supabase (see the
 * TaskCompletion model) so it survives across sessions and devices. These
 * thin wrappers are shared by the dashboard and checklist pages, which layer
 * optimistic UI updates + revert-on-error on top of them.
 */

const ENDPOINT = "/api/tasks/complete";

/** Fetch the taskIds the signed-in user has marked complete. */
export async function fetchCompletedTaskIds(): Promise<string[]> {
  const res = await fetch(ENDPOINT);
  if (!res.ok) throw new Error("FETCH_FAILED");
  const data = await res.json();
  return Array.isArray(data?.completedTaskIds) ? data.completedTaskIds : [];
}

/** Persist a single task's completion state. Throws on failure so callers
 *  can revert their optimistic update. */
export async function saveTaskCompletion(
  taskId: string,
  completed: boolean
): Promise<void> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ taskId, completed }),
  });
  if (!res.ok) throw new Error("SAVE_FAILED");
}

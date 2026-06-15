import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Per-user task completion persistence (P8).
//
//   GET  → all completed taskIds for the current user
//   POST → toggle a single task's completion (body: { taskId, completed })
//
// Completion is stored as one row per (userId, taskId) in TaskCompletion.
// The presence of a row means "complete"; absence means "not complete".

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (!userId) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  try {
    const completions = await prisma.taskCompletion.findMany({
      where: { userId },
      select: { taskId: true },
    });
    return NextResponse.json({
      completedTaskIds: completions.map((c) => c.taskId),
    });
  } catch (err) {
    console.error("Task completion fetch error:", err);
    return NextResponse.json({ error: "FETCH_FAILED" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (!userId) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  const { taskId, completed } = (body ?? {}) as {
    taskId?: unknown;
    completed?: unknown;
  };

  if (
    typeof taskId !== "string" ||
    taskId.length === 0 ||
    typeof completed !== "boolean"
  ) {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }

  try {
    if (completed) {
      await prisma.taskCompletion.upsert({
        where: { userId_taskId: { userId, taskId } },
        create: { userId, taskId },
        update: {},
      });
    } else {
      await prisma.taskCompletion.deleteMany({
        where: { userId, taskId },
      });
    }
    return NextResponse.json({ success: true, taskId, completed });
  } catch (err) {
    console.error("Task completion save error:", err);
    return NextResponse.json({ error: "SAVE_FAILED" }, { status: 500 });
  }
}

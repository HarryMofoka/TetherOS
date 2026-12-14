import { NextResponse } from "next/server";
import { sanitizeObject } from "@/lib/security/sanitizer";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth/session";

const VALID_PRIORITIES = new Set(["HIGH", "MEDIUM", "LOW"]);

export async function GET() {
  try {
    const user = await getAuthenticatedUser();
    if (process.env.DATABASE_URL) {
      if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      const dbTasks = await prisma.task.findMany({
        where: { userId: user.id },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({ tasks: dbTasks });
    }
    return NextResponse.json({ tasks: [] });
  } catch {
    return NextResponse.json({ error: "Failed to fetch tasks" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.json();
    const body = sanitizeObject(rawBody);
    const title = typeof body.title === "string" ? body.title.trim() : "";
    if (!title || title.length > 200) {
      return NextResponse.json({ error: "Task title is required (1-200 chars)." }, { status: 400 });
    }
    const rawPriority = typeof body.priority === "string" ? body.priority.toUpperCase() : "MEDIUM";
    if (!VALID_PRIORITIES.has(rawPriority)) {
      return NextResponse.json({ error: "Invalid priority value." }, { status: 400 });
    }

    if (process.env.DATABASE_URL) {
      const user = await getAuthenticatedUser();
      if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      const created = await prisma.task.create({
        data: {
          userId: user.id,
          title,
          tag: body.tag || "Personal",
          priority: rawPriority as "HIGH" | "MEDIUM" | "LOW",
          status: body.status === "Done" ? "DONE" : body.status === "In Progress" ? "IN_PROGRESS" : "TODO",
        },
      });
      return NextResponse.json({ task: created }, { status: 201 });
    }

    const newTask = {
      id: crypto.randomUUID(),
      title,
      tag: body.tag || "Personal",
      priority: body.priority || "Medium",
      status: body.status || "To Do",
    };
    return NextResponse.json({ task: newTask }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const rawBody = await request.json();
    const body = sanitizeObject(rawBody);
    const { id, status, title, priority } = body;

    if (!id) return NextResponse.json({ error: "Missing Task ID" }, { status: 400 });

    if (process.env.DATABASE_URL) {
      const user = await getAuthenticatedUser();
      if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      const updated = await prisma.task.updateMany({
        where: { id, userId: user.id },
        data: {
          ...(title && { title }),
          ...(status && { status: status === "Done" ? "DONE" : status === "In Progress" ? "IN_PROGRESS" : "TODO" }),
          ...(priority && VALID_PRIORITIES.has(String(priority).toUpperCase()) && {
            priority: String(priority).toUpperCase() as "HIGH" | "MEDIUM" | "LOW",
          }),
        },
      });
      if (updated.count === 0) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to update task" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ error: "Missing Task ID" }, { status: 400 });

    if (process.env.DATABASE_URL) {
      const user = await getAuthenticatedUser();
      if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      const deleted = await prisma.task.deleteMany({ where: { id, userId: user.id } });
      if (deleted.count === 0) {
        return NextResponse.json({ error: "Task not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete task" }, { status: 500 });
  }
}

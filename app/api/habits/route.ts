import { NextResponse } from "next/server";
import { sanitizeObject } from "@/lib/security/sanitizer";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth/session";

export async function GET() {
  try {
    if (process.env.DATABASE_URL) {
      const user = await getAuthenticatedUser();
      if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      const habits = await prisma.habit.findMany({
        where: { userId: user.id },
        include: { logs: true },
        orderBy: { createdAt: "desc" },
      });
      return NextResponse.json({ habits });
    }
    return NextResponse.json({ habits: [] });
  } catch {
    return NextResponse.json({ error: "Failed to fetch habits" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const rawBody = await request.json();
    const body = sanitizeObject(rawBody);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (!name || name.length > 160) {
      return NextResponse.json({ error: "Habit name is required (1-160 chars)." }, { status: 400 });
    }

    if (process.env.DATABASE_URL) {
      const user = await getAuthenticatedUser();
      if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      const habit = await prisma.habit.create({
        data: {
          userId: user.id,
          name,
          targetFrequency: Number(body.targetFrequency) || 1,
        },
      });
      return NextResponse.json({ habit }, { status: 201 });
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid habit payload" }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const rawBody = await request.json();
    const body = sanitizeObject(rawBody);
    const { id, completedToday } = body;

    if (!id) return NextResponse.json({ error: "Missing Habit ID" }, { status: 400 });

    if (process.env.DATABASE_URL) {
      const user = await getAuthenticatedUser();
      if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

      const existing = await prisma.habit.findFirst({
        where: { id, userId: user.id },
      });
      if (!existing) {
        return NextResponse.json({ error: "Habit not found" }, { status: 404 });
      }

      const todayStr = new Date().toISOString().split("T")[0];
      if (completedToday) {
        await prisma.habitLog.upsert({
          where: { habitId_dateDate: { habitId: id, dateDate: todayStr } },
          create: { habitId: id, dateDate: todayStr },
          update: {},
        });
        const nextStreak = existing.currentStreak + 1;
        await prisma.habit.update({
          where: { id },
          data: {
            currentStreak: nextStreak,
            bestStreak: Math.max(existing.bestStreak, nextStreak),
          },
        });
      } else {
        await prisma.habitLog.deleteMany({
          where: { habitId: id, dateDate: todayStr },
        });
        // Floor currentStreak at 0 so untoggling never yields negative streaks.
        await prisma.habit.update({
          where: { id },
          data: { currentStreak: Math.max(0, existing.currentStreak - 1) },
        });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to toggle habit" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) return NextResponse.json({ error: "Missing Habit ID" }, { status: 400 });

    if (process.env.DATABASE_URL) {
      const user = await getAuthenticatedUser();
      if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      const deleted = await prisma.habit.deleteMany({ where: { id, userId: user.id } });
      if (deleted.count === 0) {
        return NextResponse.json({ error: "Habit not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Failed to delete habit" }, { status: 500 });
  }
}

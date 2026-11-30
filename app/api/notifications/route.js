import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbService } from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const notifications = await dbService.getNotifications(session.user.id);
    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return NextResponse.json({ notifications, unreadCount });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load notifications" },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || (session.user.role !== "trainer" && session.user.role !== "admin")) {
      return NextResponse.json(
        { error: "Only coaches or admins can send training updates." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { traineeId = "ALL", title, message } = body;

    if (!message || !message.trim()) {
      return NextResponse.json(
        { error: "Update message cannot be empty." },
        { status: 400 }
      );
    }

    const result = await dbService.sendTrainerUpdate({
      trainerId: session.user.id,
      traineeId,
      title: title?.trim() || "Coaching Update",
      message: message.trim(),
    });

    return NextResponse.json({ success: true, ...result }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to send coaching update" },
      { status: 400 }
    );
  }
}

export async function PATCH(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    if (body.markAll) {
      await dbService.markAllNotificationsAsRead(session.user.id);
    } else if (body.notifId) {
      await dbService.markNotificationAsRead(body.notifId);
    }

    const notifications = await dbService.getNotifications(session.user.id);
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return NextResponse.json({ success: true, notifications, unreadCount });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to update notifications" },
      { status: 400 }
    );
  }
}

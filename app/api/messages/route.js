import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbService } from "@/lib/db";

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const requestedPeerId = searchParams.get("peerId");

    const contacts = await dbService.getAuthorizedChatContacts(session.user.id);
    const activeContactId =
      requestedPeerId && contacts.some((c) => c.id === requestedPeerId)
        ? requestedPeerId
        : contacts[0]?.id || null;

    let messages = [];
    if (activeContactId) {
      messages = await dbService.getMessages({
        userId1: session.user.id,
        userId2: activeContactId,
      });
    }

    return NextResponse.json({ contacts, activeContactId, messages });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to load messages" },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const { recipientId, text } = body;

    if (!recipientId || !text || !text.trim()) {
      return NextResponse.json(
        { error: "Recipient and message text are required." },
        { status: 400 }
      );
    }

    const msg = await dbService.sendMessage({
      senderId: session.user.id,
      recipientId,
      text: text.trim(),
    });

    return NextResponse.json({ message: msg }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to send message" },
      { status: 403 }
    );
  }
}

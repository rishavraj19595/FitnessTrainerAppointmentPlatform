"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import {
  MessageSquare,
  Send,
  Megaphone,
  Star,
  Users,
  CheckCircle2,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { toast } from "sonner";

export default function TrainerMessagesPage() {
  const { data: session } = useSession();
  const [contacts, setContacts] = useState([]);
  const [activeContactId, setActiveContactId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  // Send Update / Notification to Trainee(s)
  const [updateTarget, setUpdateTarget] = useState("ALL");
  const [updateTitle, setUpdateTitle] = useState("");
  const [updateMessage, setUpdateMessage] = useState("");
  const [sendingUpdate, setSendingUpdate] = useState(false);

  // Received Feedback
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const chatEndRef = useRef(null);

  const loadChat = async (peerId = activeContactId) => {
    try {
      const url = peerId ? `/api/messages?peerId=${encodeURIComponent(peerId)}` : "/api/messages";
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setContacts(data.contacts || []);
        setActiveContactId(data.activeContactId || null);
        setMessages(data.messages || []);
      }
    } catch (e) {}
  };

  const loadReviews = async () => {
    try {
      const res = await fetch("/api/reviews");
      if (res.ok) {
        const data = await res.json();
        setReviews(data.reviews || []);
      }
    } catch (e) {}
  };

  useEffect(() => {
    const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
    const initialPeer = params?.get("peerId") || null;
    Promise.all([loadChat(initialPeer), loadReviews()]).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!activeContactId) return;
    const interval = setInterval(() => {
      loadChat(activeContactId);
      loadReviews();
    }, 5000);
    return () => clearInterval(interval);
  }, [activeContactId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const activeContact = contacts.find((c) => c.id === activeContactId) || null;

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() || !activeContactId) return;
    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId: activeContactId, text: text.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setText("");
      await loadChat(activeContactId);
    } catch (err) {
      toast.error(err.message || "Failed to send message");
    } finally {
      setSending(false);
    }
  };

  const handleSendUpdate = async (e) => {
    e.preventDefault();
    if (!updateMessage.trim()) {
      toast.error("Please enter an update message.");
      return;
    }
    setSendingUpdate(true);
    try {
      const res = await fetch("/api/notifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          traineeId: updateTarget,
          title: updateTitle.trim() || "Coaching Update",
          message: updateMessage.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`Update delivered to ${data.count} trainee(s)!`);
      setUpdateTitle("");
      setUpdateMessage("");
    } catch (err) {
      toast.error(err.message || "Failed to send update");
    } finally {
      setSendingUpdate(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-black tracking-tight">
          Trainee Chat, Coaching Updates & Feedback
        </h1>
        <p className="text-xs text-zinc-500 mt-1">
          Chat privately with your assigned trainees, push workout/schedule updates, and review trainee feedback.
        </p>
      </div>

      {loading ? (
        <Card className="p-10 text-center text-xs text-zinc-500">Loading messages...</Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT: 1-ON-1 CHAT WITH ASSIGNED TRAINEES */}
          <Card className="lg:col-span-2 flex flex-col h-[540px] overflow-hidden p-0">
            <div className="p-4 border-b border-zinc-200 bg-zinc-950 text-white flex flex-wrap items-center justify-between gap-3">
              {activeContact ? (
                <div className="flex items-center gap-3">
                  <img
                    src={activeContact.avatar || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400"}
                    alt={activeContact.name}
                    className="h-9 w-9 rounded-full object-cover border border-zinc-700"
                  />
                  <div>
                    <p className="text-xs font-black">{activeContact.name}</p>
                    <p className="text-[10px] text-zinc-400">{activeContact.subtitle}</p>
                  </div>
                </div>
              ) : (
                <p className="text-xs font-bold text-zinc-400">No assigned trainees to chat with yet</p>
              )}

              {contacts.length > 0 && (
                <select
                  value={activeContactId || ""}
                  onChange={(e) => {
                    setActiveContactId(e.target.value);
                    loadChat(e.target.value);
                  }}
                  className="text-xs bg-zinc-900 border border-zinc-700 text-white rounded-lg px-2.5 py-1.5 font-semibold"
                >
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-zinc-50">
              {!activeContact ? (
                <div className="text-center py-20 text-xs text-zinc-500">
                  Once trainees book sessions with you or are assigned to you, you can chat here.
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-20 space-y-2">
                  <MessageSquare className="h-8 w-8 text-zinc-300 mx-auto" />
                  <p className="text-xs text-zinc-500">
                    No messages with {activeContact.name} yet. Send a welcome message below!
                  </p>
                </div>
              ) : (
                messages.map((m) => {
                  const isMine = m.senderId === session?.user?.id;
                  return (
                    <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs ${
                          isMine
                            ? "bg-black text-white rounded-br-sm"
                            : "bg-white text-zinc-900 border border-zinc-200 rounded-bl-sm"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{m.text}</p>
                        <p className="text-[9px] text-zinc-400 mt-1 text-right">
                          {new Date(m.sentAt || m.createdAt).toLocaleTimeString("en-IN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-3 border-t border-zinc-200 bg-white flex items-center gap-2">
              <input
                type="text"
                disabled={!activeContact}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={activeContact ? `Reply to ${activeContact.name}...` : "Select a trainee"}
                className="flex-1 text-xs px-3 py-2.5 border border-zinc-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-black"
              />
              <Button
                type="submit"
                disabled={sending || !activeContact || !text.trim()}
                className="bg-black text-white hover:bg-zinc-800 h-9 px-4 text-xs font-bold gap-1.5"
              >
                <Send className="h-3.5 w-3.5" />
                Send
              </Button>
            </form>
          </Card>

          {/* RIGHT: SEND COACHING UPDATE / NOTIFICATION */}
          <Card className="p-5 space-y-4">
            <div className="border-b border-zinc-100 pb-2">
              <h2 className="text-xs font-bold text-black uppercase tracking-wider flex items-center gap-1.5">
                <Megaphone className="h-4 w-4 text-black" />
                Send Notification / Update
              </h2>
              <p className="text-[11px] text-zinc-500 mt-0.5">
                Push an instant alert or schedule reminder to your trainee(s).
              </p>
            </div>

            <form onSubmit={handleSendUpdate} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-zinc-700 mb-1">Recipient</label>
                <select
                  value={updateTarget}
                  onChange={(e) => setUpdateTarget(e.target.value)}
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg bg-white font-semibold"
                >
                  <option value="ALL">All My Assigned Trainees ({contacts.length})</option>
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-zinc-700 mb-1">Update Title</label>
                <input
                  type="text"
                  value={updateTitle}
                  onChange={(e) => setUpdateTitle(e.target.value)}
                  placeholder="e.g. Tomorrow's Session Reminder"
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                />
              </div>

              <div>
                <label className="block font-bold text-zinc-700 mb-1">Update Message *</label>
                <textarea
                  rows={4}
                  required
                  value={updateMessage}
                  onChange={(e) => setUpdateMessage(e.target.value)}
                  placeholder="e.g. Please upload your morning fasted weight and stay hydrated before our 7 AM leg day session."
                  className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                />
              </div>

              <Button
                type="submit"
                disabled={sendingUpdate || contacts.length === 0}
                className="w-full bg-black text-white hover:bg-zinc-800 text-xs font-bold h-9"
              >
                {sendingUpdate ? "Sending Update..." : "Send Coaching Update"}
              </Button>
            </form>
          </Card>
        </div>
      )}

      {/* RECEIVED FEEDBACK FROM TRAINEES */}
      <Card className="p-6 space-y-4">
        <h2 className="text-sm font-bold text-black uppercase tracking-wider flex items-center gap-2">
          <Star className="h-4 w-4 text-amber-500" />
          Trainee Feedback & Reviews ({reviews.length})
        </h2>

        {reviews.length === 0 ? (
          <p className="text-xs text-zinc-500 text-center py-6">No trainee feedback submitted yet.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((r) => (
              <div key={r.id} className="p-4 rounded-xl border border-zinc-200 bg-zinc-50 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-black">{r.traineeName}</span>
                  <Badge variant="secondary" className="text-amber-700 bg-amber-50 border-amber-200 font-black">
                    {r.rating} ★
                  </Badge>
                </div>
                <p className="text-zinc-700">{r.comment}</p>
                <p className="text-[10px] text-zinc-400">
                  {new Date(r.createdAt).toLocaleDateString("en-IN")}
                </p>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

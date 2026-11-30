"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import {
  MessageSquare,
  Send,
  Star,
  Bell,
  ShieldCheck,
  CheckCheck,
  UserCheck,
  AlertCircle,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { toast } from "sonner";

export default function TraineeMessagesPage() {
  const { data: session } = useSession();
  const [contacts, setContacts] = useState([]);
  const [activeContactId, setActiveContactId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  // Feedback / Review state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [myReviews, setMyReviews] = useState([]);

  // Notifications & Updates from trainer
  const [notifications, setNotifications] = useState([]);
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

  const loadExtras = async () => {
    try {
      const [notifRes, revRes] = await Promise.all([
        fetch("/api/notifications"),
        fetch("/api/reviews"),
      ]);
      if (notifRes.ok) {
        const nData = await notifRes.json();
        setNotifications(nData.notifications || []);
      }
      if (revRes.ok) {
        const rData = await revRes.json();
        setMyReviews(rData.reviews || []);
      }
    } catch (e) {}
  };

  useEffect(() => {
    Promise.all([loadChat(), loadExtras()]).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!activeContactId) return;
    const interval = setInterval(() => {
      loadChat(activeContactId);
      loadExtras();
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

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!activeContactId) {
      toast.error("No assigned trainer available for feedback.");
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trainerId: activeContactId,
          rating,
          comment,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Feedback submitted to your coach!");
      setComment("");
      setRating(5);
      await loadExtras();
    } catch (err) {
      toast.error(err.message || "Failed to submit feedback");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        toast.success("All notifications marked as read.");
      }
    } catch (e) {}
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-black tracking-tight">
          Coach Chat, Feedback & Updates
        </h1>
        <p className="text-xs text-zinc-500 mt-1">
          Private 1-on-1 messaging exclusively with your assigned or booked trainer, session feedback, and real-time trainer updates.
        </p>
      </div>

      {loading ? (
        <Card className="p-10 text-center text-xs text-zinc-500">Loading communication hub...</Card>
      ) : contacts.length === 0 ? (
        <Card className="p-10 text-center space-y-3">
          <AlertCircle className="h-10 w-10 text-zinc-400 mx-auto" />
          <p className="text-sm font-bold text-black">No Assigned or Booked Trainer Yet</p>
          <p className="text-xs text-zinc-500 max-w-md mx-auto">
            Private chat and trainer feedback are restricted strictly to your assigned coach or a coach you have booked a session with.
          </p>
          <Link href="/trainee/trainers" className="inline-block pt-2">
            <Button size="sm" className="bg-black text-white hover:bg-zinc-800 text-xs font-bold">
              Find & Book a Coach
            </Button>
          </Link>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT 2 COLS: 1-ON-1 PRIVATE CHAT */}
          <Card className="lg:col-span-2 flex flex-col h-[540px] overflow-hidden p-0">
            {/* Contact selector / header */}
            <div className="p-4 border-b border-zinc-200 bg-zinc-950 text-white flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={activeContact?.avatar || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400"}
                  alt={activeContact?.name}
                  className="h-9 w-9 rounded-full object-cover border border-zinc-700"
                />
                <div>
                  <p className="text-xs font-black flex items-center gap-1.5">
                    Coach {activeContact?.name}
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                  </p>
                  <p className="text-[10px] text-zinc-400 truncate max-w-xs">
                    {activeContact?.subtitle}
                  </p>
                </div>
              </div>

              {contacts.length > 1 && (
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
                      Coach {c.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Messages Thread */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-zinc-50">
              {messages.length === 0 ? (
                <div className="text-center py-16 space-y-2">
                  <MessageSquare className="h-8 w-8 text-zinc-300 mx-auto" />
                  <p className="text-xs font-semibold text-zinc-600">
                    Start a private conversation with Coach {activeContact?.name}
                  </p>
                  <p className="text-[11px] text-zinc-400">
                    Ask about workout form, meal substitutions, recovery, or session timings.
                  </p>
                </div>
              ) : (
                messages.map((m) => {
                  const isMine = m.senderId === session?.user?.id;
                  return (
                    <div
                      key={m.id}
                      className={`flex ${isMine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[78%] rounded-2xl px-3.5 py-2.5 text-xs shadow-xs ${
                          isMine
                            ? "bg-black text-white rounded-br-sm"
                            : "bg-white text-zinc-900 border border-zinc-200 rounded-bl-sm"
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{m.text}</p>
                        <p
                          className={`text-[9px] mt-1 ${
                            isMine ? "text-zinc-400 text-right" : "text-zinc-400"
                          }`}
                        >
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

            {/* Message Input */}
            <form
              onSubmit={handleSendMessage}
              className="p-3 border-t border-zinc-200 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder={`Message Coach ${activeContact?.name}...`}
                className="flex-1 text-xs px-3 py-2.5 border border-zinc-300 rounded-xl focus:outline-none focus:ring-1 focus:ring-black"
              />
              <Button
                type="submit"
                disabled={sending || !text.trim()}
                className="bg-black text-white hover:bg-zinc-800 h-9 px-4 text-xs font-bold gap-1.5"
              >
                <Send className="h-3.5 w-3.5" />
                {sending ? "Sending" : "Send"}
              </Button>
            </form>
          </Card>

          {/* RIGHT COL: GIVE FEEDBACK + UPDATES */}
          <div className="space-y-6">
            {/* Feedback Form */}
            <Card className="p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-2">
                <h2 className="text-xs font-bold text-black uppercase tracking-wider flex items-center gap-1.5">
                  <Star className="h-4 w-4 text-amber-500" />
                  Give Trainer Feedback
                </h2>
              </div>

              <form onSubmit={handleSubmitFeedback} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-zinc-700 mb-1">
                    Rating for Coach {activeContact?.name}
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className={`p-1.5 rounded-lg border transition-all ${
                          rating >= star
                            ? "bg-amber-50 border-amber-300 text-amber-500"
                            : "bg-zinc-50 border-zinc-200 text-zinc-300"
                        }`}
                      >
                        <Star className="h-4 w-4 fill-current" />
                      </button>
                    ))}
                    <span className="ml-2 font-black text-black">{rating}/5</span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-zinc-700 mb-1">
                    Your Feedback / Session Review
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share how your workouts, diet chart, and coaching support are helping you..."
                    className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full bg-black text-white hover:bg-zinc-800 text-xs font-bold h-9"
                >
                  {submittingReview ? "Submitting..." : "Submit Feedback"}
                </Button>
              </form>

              {myReviews.length > 0 && (
                <div className="pt-3 border-t border-zinc-100 space-y-2">
                  <p className="text-[10px] font-bold text-zinc-500 uppercase">Your Submitted Reviews</p>
                  {myReviews.slice(0, 3).map((r) => (
                    <div key={r.id} className="p-2.5 bg-zinc-50 rounded-lg border border-zinc-200 text-[11px]">
                      <div className="flex items-center justify-between font-bold text-black">
                        <span>Coach {r.trainerName}</span>
                        <span className="text-amber-600">{r.rating} ★</span>
                      </div>
                      {r.comment && <p className="text-zinc-600 mt-1">{r.comment}</p>}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* NOTIFICATIONS & UPDATES FROM TRAINER */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <h2 className="text-sm font-bold text-black uppercase tracking-wider flex items-center gap-2">
            <Bell className="h-4 w-4 text-black" />
            Notifications & Coaching Updates ({notifications.length})
          </h2>
          {notifications.some((n) => !n.isRead) && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={handleMarkAllRead}
              className="text-xs font-bold h-8 gap-1.5"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
            </Button>
          )}
        </div>

        {notifications.length === 0 ? (
          <p className="text-xs text-zinc-500 text-center py-6">
            No notifications or coach updates yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  n.isRead
                    ? "bg-white border-zinc-200"
                    : "bg-emerald-50/40 border-emerald-200"
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-black">{n.title}</span>
                    <Badge variant="secondary" className="text-[9px]">
                      {n.category}
                    </Badge>
                    {!n.isRead && (
                      <span className="text-[9px] font-black text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">
                        NEW
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-700">{n.message}</p>
                  <p className="text-[10px] text-zinc-400">
                    From: {n.senderName || "FitPulse"} •{" "}
                    {new Date(n.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>
                {n.link && (
                  <Link href={n.link}>
                    <Button size="sm" variant="outline" className="text-[11px] font-bold h-7 shrink-0">
                      Open →
                    </Button>
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

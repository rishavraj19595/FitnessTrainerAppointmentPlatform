"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { Dumbbell, Menu, X, LogOut, LayoutDashboard, Bell, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { GreetingText } from "@/components/ui/GreetingText";

export function Navbar() {
  const { data: session } = useSession();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const notifRef = useRef(null);

  const fetchNotifications = async () => {
    if (!session?.user?.id) return;
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (e) {}
  };

  useEffect(() => {
    if (!session?.user?.id) return;
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000);
    return () => clearInterval(interval);
  }, [session?.user?.id]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const handleMarkRead = async (notif) => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ notifId: notif.id }),
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      }
    } catch (e) {}
    setNotifOpen(false);
    if (notif.link) {
      router.push(notif.link);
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
        setUnreadCount(0);
      }
    } catch (e) {}
  };

  const getDashboardLink = () => {
    if (!session) return "/login";
    if (session.user.role === "trainer") return "/trainer/dashboard";
    if (session.user.role === "admin") return "/admin/dashboard";
    return "/trainee/dashboard";
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-black text-white border-b border-zinc-800 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand */}
        <Link href="/" className="flex items-center space-x-2.5">
          <div className="h-9 w-9 bg-white text-black rounded-lg flex items-center justify-center font-black">
            <Dumbbell className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-black tracking-wider text-white">
              FIT<span className="text-zinc-400">PULSE</span>
            </span>
            <span className="text-[9px] font-semibold tracking-widest text-zinc-400 uppercase">
              INDIA • GYM SAAS
            </span>
          </div>
        </Link>

        {/* Center: Greeting after login (replacing the 3 buttons) OR Public Navigation Links when logged out */}
        {session ? (
          <div className="hidden md:flex items-center space-x-2 text-sm font-semibold text-zinc-200">
            <span className="text-base">👋</span>
            <GreetingText
              name={session.user.name}
              role={session.user.role}
              className="font-bold tracking-tight text-white"
            />
          </div>
        ) : (
          <nav className="hidden md:flex items-center space-x-8 text-xs font-semibold text-zinc-300">
            <Link href="/trainee/trainers" className="hover:text-white transition-colors">
              Find Trainers
            </Link>
            <Link href="/#packages" className="hover:text-white transition-colors">
              Workout Packages
            </Link>
            <Link href="/#how-it-works" className="hover:text-white transition-colors">
              How It Works
            </Link>
          </nav>
        )}

        {/* Right Action Section */}
        <div className="hidden md:flex items-center space-x-3">
          {session ? (
            <div className="flex items-center space-x-3">
              {/* Notifications Bell Dropdown */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => {
                    setNotifOpen(!notifOpen);
                    if (!notifOpen) fetchNotifications();
                  }}
                  title="Notifications & Trainer Updates"
                  className="relative p-2 text-zinc-300 hover:text-white hover:bg-zinc-900 rounded-lg transition-colors"
                >
                  <Bell className="h-4 w-4" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full bg-emerald-500 text-black text-[9px] font-black flex items-center justify-center">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white text-black rounded-xl border border-zinc-200 shadow-2xl overflow-hidden z-50">
                    <div className="px-3.5 py-2.5 bg-zinc-950 text-white flex items-center justify-between">
                      <span className="text-xs font-bold">Notifications & Updates</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllRead}
                          className="text-[10px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                        >
                          <CheckCheck className="h-3 w-3" /> Mark all read
                        </button>
                      )}
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-zinc-100">
                      {notifications.length === 0 ? (
                        <p className="text-xs text-zinc-500 text-center py-6">
                          No notifications yet.
                        </p>
                      ) : (
                        notifications.slice(0, 12).map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => handleMarkRead(n)}
                            className={`w-full text-left px-3.5 py-2.5 hover:bg-zinc-50 transition-colors flex flex-col gap-0.5 ${
                              !n.isRead ? "bg-emerald-50/40" : "bg-white"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-black truncate">
                                {n.title}
                              </span>
                              {!n.isRead && (
                                <span className="h-2 w-2 rounded-full bg-emerald-500 shrink-0" />
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-600 line-clamp-2">
                              {n.message}
                            </p>
                            <span className="text-[9px] text-zinc-400 font-semibold">
                              From: {n.senderName || "FitPulse"}
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <Link href={getDashboardLink()}>
                <Button size="sm" className="bg-white text-black hover:bg-zinc-200 text-xs font-bold gap-1.5 h-8">
                  <LayoutDashboard className="h-3.5 w-3.5" />
                  Dashboard
                </Button>
              </Link>

              <Badge variant="secondary" className="bg-zinc-800 text-zinc-200 border-zinc-700 capitalize text-[10px]">
                {session.user.role}
              </Badge>

              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                title="Log out"
                className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-900 rounded-lg transition-colors"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center space-x-2">
              <Link href="/login">
                <Button variant="ghost" size="sm" className="text-zinc-300 hover:text-white hover:bg-zinc-900 text-xs h-8">
                  Sign In
                </Button>
              </Link>
              <Link href="/signup">
                <Button size="sm" className="bg-white text-black hover:bg-zinc-200 text-xs font-bold h-8">
                  Join Now
                </Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-zinc-400 hover:text-white focus:outline-none"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-zinc-950 border-b border-zinc-800 px-4 pt-2 pb-6 space-y-3">
          {session ? (
            <div className="py-2 text-sm font-bold text-white border-b border-zinc-800 flex items-center space-x-1.5">
              <span>👋</span>
              <GreetingText name={session.user.name} role={session.user.role} />
            </div>
          ) : (
            <>
              <Link
                href="/trainee/trainers"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-semibold text-zinc-300 hover:text-white py-2"
              >
                Find Trainers
              </Link>
              <Link
                href="/#packages"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-semibold text-zinc-300 hover:text-white py-2"
              >
                Workout Packages
              </Link>
            </>
          )}

          <div className="pt-3 border-t border-zinc-800 space-y-2">
            {session ? (
              <>
                <Link
                  href={getDashboardLink()}
                  onClick={() => setMobileMenuOpen(false)}
                  className="block"
                >
                  <Button className="w-full bg-white text-black font-bold text-xs h-9">
                    Go to Dashboard
                  </Button>
                </Link>
                <Button
                  variant="outline"
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="w-full border-zinc-700 text-white bg-transparent hover:bg-zinc-900 text-xs h-9"
                >
                  Log Out
                </Button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button variant="outline" className="w-full border-zinc-700 text-white bg-transparent text-xs h-9">
                    Sign In
                  </Button>
                </Link>
                <Link href="/signup" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full bg-white text-black text-xs font-bold h-9">
                    Join Now
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

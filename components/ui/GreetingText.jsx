"use client";

import React, { useState, useEffect } from "react";
import { formatGreeting } from "@/lib/utils";

/**
 * Renders a reactive, client-synchronized time-based greeting:
 * - 04:00 to 11:59 => "Good morning"
 * - 12:00 to 16:59 => "Good afternoon"
 * - 17:00 to 03:59 => "Good evening"
 *
 * Automatically updates in real time when time crosses hour boundaries.
 */
export function GreetingText({ name, role = "trainee", className = "" }) {
  const [greeting, setGreeting] = useState(() => formatGreeting(name, role));

  useEffect(() => {
    function computeGreeting() {
      if (!name) {
        setGreeting("");
        return;
      }
      const hour = new Date().getHours();
      let salutation = "Good evening";
      if (hour >= 4 && hour < 12) {
        salutation = "Good morning";
      } else if (hour >= 12 && hour < 17) {
        salutation = "Good afternoon";
      } else {
        salutation = "Good evening";
      }
      const coachPrefix = role === "trainer" ? "Coach " : "";
      setGreeting(`${salutation}, ${coachPrefix}${name}`);
    }

    computeGreeting();
    const interval = setInterval(computeGreeting, 30000); // refresh every 30 seconds
    return () => clearInterval(interval);
  }, [name, role]);

  return <span className={className}>{greeting}</span>;
}

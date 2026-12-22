/* gHead — subhead with gym back routing (prototype 6119). */
import React from "react";
import { SubHead } from "../../ui/chrome";

/** Prototype gHead(title, back, right). back==="HOME" → section home; else g-screen. */
export function GymHead({ title, back, right }: { title: string; back: string; right?: React.ReactNode }) {
  const isHome = back === "HOME" || back === "home";
  return (
    <SubHead
      title={title}
      back={isHome ? "section" : "g-screen"}
      backV={isHome ? "home" : back}
      right={right}
    />
  );
}

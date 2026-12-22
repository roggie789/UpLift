/* GYM-PAGES: renderGym router (prototype 6122–6252). register.ts owned by GYM-WORKOUT — left alone. */
import React, { useEffect } from "react";
import { AppState } from "react-native";
import { usePage } from "../../app/Page";
import { S, G, useApp, render } from "../../core/state";
import { keyOf } from "../../core/dates";
import * as gymStats from "../../logic/gymStats";
import { GymHomePage } from "./GymHome";
import {
  StatsPage,
  ExercisesPage,
  ExDetailPage,
  BodyweightPage,
  StartPage,
  GymRingHistPage,
} from "./GymSubPages";
import {
  WorkoutPage,
  HistoryPage,
  PRsPage,
  BadgesPage,
  TemplatesPage,
  ClanPage,
  ClanCreatePage,
  ClanHistPage,
  FriendPage,
  ClanSetupPage,
} from "./_deps";

/**
 * Gym section. When a workout is active and we're not peeking (and not a swipe ghost),
 * show WorkoutPage. Otherwise route by G().screen (ghost → "home").
 */
export function GymSection() {
  useApp();
  const page = usePage();
  const g = G();

  // Prototype visibilitychange: redraw when the calendar day rolls over while foregrounded.
  useEffect(() => {
    const sync = () => {
      const k = keyOf(new Date());
      if (k !== gymStats._gymDayKey) {
        (gymStats as any)._gymDayKey = k;
        render();
      }
    };
    const sub = AppState.addEventListener("change", (st) => {
      if (st === "active") sync();
    });
    sync();
    return () => sub.remove();
  }, []);

  if (g.active && !S.gPeek && !page.ghost) {
    return <WorkoutPage />;
  }

  // Peek: during a workout, Clan/Stats (etc.) open over it; back returns to the workout.
  let screen: string;
  if (g.active && S.gPeek && !page.ghost) {
    screen = S.gPeek;
  } else {
    if (!page.ghost) S.gPeek = null;
    screen = page.ghost ? "home" : g.screen;
  }

  return <GymPageFor screen={screen || "home"} />;
}

function GymPageFor({ screen }: { screen: string }) {
  switch (screen) {
    case "history":
      return <HistoryPage />;
    case "prs":
      return <PRsPage />;
    case "templates":
      return <TemplatesPage />;
    case "badges":
      return <BadgesPage />;
    case "clan":
      return <ClanPage />;
    case "clancreate":
      return <ClanCreatePage />;
    case "clansetup":
      return <ClanSetupPage />;
    case "clanhist":
      return <ClanHistPage />;
    case "friend":
      return <FriendPage />;
    case "start":
      return <StartPage />;
    case "stats":
      return <StatsPage />;
    case "ringhist":
      return <GymRingHistPage />;
    case "exercises":
      return <ExercisesPage />;
    case "exdetail":
      return <ExDetailPage />;
    case "bodyweight":
      return <BodyweightPage />;
    case "home":
    default:
      return <GymHomePage />;
  }
}

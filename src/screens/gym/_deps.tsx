/**
 * Integration shims for modules owned by other domains.
 * Prefer real imports when those files exist; until then GymSection still typechecks.
 * GYM-WORKOUT: WorkoutPage, History/PRs/Badges/Templates, train grid, battle log.
 * HOME-B: ClanPages.
 */
import React from "react";
import { View } from "react-native";
import { Page } from "../../app/Page";
import { Txt } from "../../ui/Txt";
import { SubHead } from "../../ui/chrome";

function stub(name: string, backV = "home") {
  return function StubPage() {
    return (
      <Page>
        <SubHead title={name} back="g-screen" backV={backV} />
        <Txt>{name} (awaiting domain port)</Txt>
      </Page>
    );
  };
}

let WorkoutPage: React.ComponentType = stub("Workout");
let HistoryPage: React.ComponentType = stub("History");
let PRsPage: React.ComponentType = stub("PRs", "stats");
let BadgesPage: React.ComponentType = stub("Achievements", "stats");
let TemplatesPage: React.ComponentType = stub("Templates");
let ClanPage: React.ComponentType = stub("Clan");
let ClanCreatePage: React.ComponentType = stub("Create clan", "clan");
let ClanHistPage: React.ComponentType = stub("Clan history", "clan");
let FriendPage: React.ComponentType = stub("Friend", "clan");
let ClanSetupPage: React.ComponentType = stub("Clan setup");
let GymTrainGrid: React.ComponentType = () => <View />;
let BattleLog: React.ComponentType<{ workouts?: any[] }> = () => (
  <Txt>No workouts yet. Tap LIFT to log your first.</Txt>
);

try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const w = require("../workout/WorkoutPage");
  if (w?.WorkoutPage) WorkoutPage = w.WorkoutPage;
} catch (_) {}
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const g = require("../workout/GymPages");
  if (g?.HistoryPage) HistoryPage = g.HistoryPage;
  if (g?.PRsPage) PRsPage = g.PRsPage;
  if (g?.BadgesPage) BadgesPage = g.BadgesPage;
  if (g?.TemplatesPage) TemplatesPage = g.TemplatesPage;
  if (g?.GymTrainGrid) GymTrainGrid = g.GymTrainGrid;
  if (g?.BattleLog) BattleLog = g.BattleLog;
  if (g?.gymTrainGrid) GymTrainGrid = g.gymTrainGrid;
  if (g?.battleLog) BattleLog = g.battleLog;
} catch (_) {}
try {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const c = require("../meta/ClanPages");
  if (c?.ClanPage) ClanPage = c.ClanPage;
  if (c?.ClanCreatePage) ClanCreatePage = c.ClanCreatePage;
  if (c?.ClanHistPage) ClanHistPage = c.ClanHistPage;
  if (c?.FriendPage) FriendPage = c.FriendPage;
  if (c?.ClanSetupPage) ClanSetupPage = c.ClanSetupPage;
} catch (_) {}

export {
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
  GymTrainGrid,
  BattleLog,
};

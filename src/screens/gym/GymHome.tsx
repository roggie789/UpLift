/* Gym landing page (prototype renderGymPage home branch). */
import React from "react";
import { View } from "react-native";
import { Page, NoSwipe } from "../../app/Page";
import { useApp, G } from "../../core/state";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { BigHead } from "../../ui/chrome";
import { Txt } from "../../ui/Txt";
import { Icon } from "../../ui/Icon";
import { Btn } from "../../ui/Btn";
import { SecHead } from "../../ui/kit";
import { wList } from "../../logic/gym";
import { TodayPlanCard } from "./GymCal";
import { LiftBlock, FormStrip, BeatCard } from "./LiftRings";
import { GymTrainGrid, BattleLog } from "./_deps";
import { TourSpot } from "../../ui/tourSpot";

function tList() {
  try {
    return require("../../logic/gym").tList?.() || Object.values(G().templates || {});
  } catch {
    return Object.values(G().templates || {});
  }
}

export function GymHomePage() {
  useApp();
  const t = useT();
  const ws = wList();
  const templates = tList();

  return (
    <Page>
      <BigHead title="Gym" />
      <TodayPlanCard />
      <LiftBlock />
      <FormStrip />
      <BeatCard />

      <View style={{ flexDirection: "row", gap: 10 }}>
        <TourSpot sel={`.gtile[data-v=templates]`} style={{ flex: 1, minWidth: 0 }}>
        <Btn
          a="g-screen"
          v="templates"
          style={{
            flex: 1,
            minWidth: 0,
            backgroundColor: t.surface,
            borderWidth: 1,
            borderColor: t.line,
            borderRadius: 16,
            padding: 12,
            gap: 3,
            boxShadow: t.shadow,
          }}
        >
          <Icon name="list-checks" size={22} color={t.accent} />
          <Txt w={700} size={14.5} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            Templates
          </Txt>
          <Txt size={12} color={t.muted} numberOfLines={1}>
            {templates.length} saved
          </Txt>
        </Btn>
        </TourSpot>
        <TourSpot sel=".gtile.clan" style={{ flex: 1, minWidth: 0 }}>
        <Btn
          a="g-screen"
          v="clan"
          style={{
            flex: 1,
            minWidth: 0,
            borderRadius: 16,
            padding: 12,
            gap: 3,
            borderWidth: 0,
            backgroundImage: `linear-gradient(150deg, ${mix(t.accent, 35, t.hero1)}, ${t.hero2})`,
            boxShadow: `0px 3px 0px rgba(0,0,0,.3), ${t.shadow}`,
          }}
        >
          <Icon name="crown" size={22} color={t.goldA} />
          <Txt d w={900} size={20} caps color="#fff" ls={0.4} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            Clan
          </Txt>
          <Txt size={12} color="rgba(255,255,255,.75)" numberOfLines={1}>
            Boss fight live
          </Txt>
        </Btn>
        </TourSpot>
        <TourSpot sel={`.gtile[data-v=stats]`} style={{ flex: 1, minWidth: 0 }}>
        <Btn
          a="g-screen"
          v="stats"
          style={{
            flex: 1,
            minWidth: 0,
            backgroundColor: t.surface,
            borderWidth: 1,
            borderColor: t.line,
            borderRadius: 16,
            padding: 12,
            gap: 3,
            boxShadow: t.shadow,
          }}
        >
          <Icon name="network" size={22} color={t.accent} />
          <Txt w={700} size={14.5} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            Stats
          </Txt>
          <Txt size={12} color={t.muted} numberOfLines={1}>
            PRs & badges
          </Txt>
        </Btn>
        </TourSpot>
      </View>

      <TourSpot sel=".gtrain" radius={16}>
        <GymTrainGrid />
      </TourSpot>

      <TourSpot sel=".gh-head" radius={8}>
      <SecHead
        title="Workout history"
        right={
          ws.length ? (
            <Txt size={12} color={t.muted}>
              {ws.length} session{ws.length === 1 ? "" : "s"}
            </Txt>
          ) : undefined
        }
      />
      </TourSpot>
      {ws.length ? (
        <NoSwipe>
          <BattleLog workouts={ws} />
        </NoSwipe>
      ) : (
        <View style={{ padding: 20, alignItems: "center" }}>
          <Txt color={t.muted} center>
            No workouts yet. Tap <Txt w={700}>LIFT</Txt> to log your first.
          </Txt>
        </View>
      )}
    </Page>
  );
}

import React from "react";
import { View } from "react-native";
import { useApp } from "../../core";
import { Txt } from "../../ui/Txt";
import { useT } from "../../theme/theme";
import { mix } from "../../theme/color";
import { jrClean } from "../../logic/meta";
import { TodoList } from "../home/TodoList";
import { TourSpot } from "../../ui/tourSpot";

/**
 * Notebook-paper to-do card on Home (prototype journalCard + jr-todo).
 * Binder strip + punched rings on the left; ruled notepad body for the list.
 */
export function JournalCard({ children }: { children?: React.ReactNode }) {
  useApp();
  const t = useT();
  jrClean();

  const body = children ?? <TodoList compact />;
  const paper = mix(t.accent, 3, t.surface2);
  const marginRed = mix("#E0574A", 55, "transparent");

  return (
    <TourSpot sel=".jr-card">
    <View
      accessibilityLabel="Notebook"
      style={{
        position: "relative",
        paddingTop: 14,
        paddingRight: 14,
        paddingBottom: 14,
        paddingLeft: 30,
        borderRadius: 20,
        backgroundColor: t.surface,
        borderWidth: 1.5,
        borderColor: t.line,
        overflow: "hidden",
        boxShadow: t.shadow,
      }}
    >
      {/* Accent binder strip */}
      <View
        pointerEvents="none"
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 18,
          backgroundImage: `linear-gradient(90deg, ${mix(t.accent, 70, "#000")}, ${t.accent})`,
        }}
      />
      {/* Punched binder holes — show page bg through the strip, not solid black dots */}
      <View
        pointerEvents="none"
        style={{ position: "absolute", left: 2.5, top: 22, bottom: 22, justifyContent: "space-between", zIndex: 1 }}
      >
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              width: 13,
              height: 13,
              borderRadius: 7,
              backgroundColor: t.bg,
              borderWidth: 1,
              borderColor: mix(t.accent, 40, "#000"),
              boxShadow: "inset 0px 1px 2px rgba(0,0,0,.25)",
            }}
          />
        ))}
      </View>

      <View style={{ alignItems: "center", marginBottom: 8 }}>
        <Txt d w={900} size={22} caps ls={0.4} center>
          To do
        </Txt>
      </View>

      {/* Ruled notepad panel (.jr-todo) */}
      <View
        style={{
          position: "relative",
          marginVertical: 2,
          marginBottom: 4,
          paddingLeft: 18,
          paddingRight: 6,
          borderRadius: 12,
          backgroundColor: paper,
          overflow: "hidden",
        }}
      >
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: 10,
            top: 0,
            bottom: 0,
            width: 1.5,
            backgroundColor: marginRed,
          }}
        />
        {body}
      </View>
    </View>
    </TourSpot>
  );
}

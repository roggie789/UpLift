/* Full To do page (prototype: bigHead("To do") + journalCard). */
import React from "react";
import { Page } from "../../app/Page";
import { useApp } from "../../core";
import { BigHead } from "../../ui/chrome";
import { TodoList } from "./TodoList";
import { JournalCard } from "../meta/JournalCard";

export function TodoPage() {
  useApp();
  return (
    <Page>
      <BigHead title="To do" back="section" backD={{ v: "home" }} />
      <JournalCard>
        <TodoList compact />
      </JournalCard>
    </Page>
  );
}

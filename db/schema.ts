import { sqliteTable, text, integer, uniqueIndex } from "drizzle-orm/sqlite-core";

export const demoActions = sqliteTable("demo_actions", {
  id: text("id").primaryKey(),
  sessionId: text("session_id").notNull(),
  actionKey: text("action_key").notNull(),
  actionType: text("action_type").notNull(),
  incidentId: text("incident_id").notNull(),
  detail: text("detail"),
  createdAt: text("created_at").notNull(),
  sequence: integer("sequence").notNull(),
}, (table) => [
  uniqueIndex("session_action_key_unique").on(table.sessionId, table.actionKey),
]);

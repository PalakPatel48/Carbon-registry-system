import { pgTable, serial, integer, date, timestamp, text, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { projectsTable } from "./projects";

export const mrvDataTable = pgTable("mrv_data", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id),
  date: date("date").notNull(),
  measurementData: jsonb("measurement_data").notNull(),
  verifiedBy: jsonb("verified_by").notNull().default([]),
  hash: text("hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMrvDataSchema = createInsertSchema(mrvDataTable).omit({ id: true, createdAt: true, hash: true, verifiedBy: true });
export type InsertMrvData = z.infer<typeof insertMrvDataSchema>;
export type MrvData = typeof mrvDataTable.$inferSelect;

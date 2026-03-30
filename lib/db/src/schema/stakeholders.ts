import { pgTable, serial, text, boolean, timestamp, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const stakeholderTypeEnum = pgEnum("stakeholder_type", ["company", "NGO", "community"]);

export const stakeholdersTable = pgTable("stakeholders", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: stakeholderTypeEnum("type").notNull(),
  email: text("email").notNull().unique(),
  verified: boolean("verified").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStakeholderSchema = createInsertSchema(stakeholdersTable).omit({ id: true, createdAt: true, verified: true });
export type InsertStakeholder = z.infer<typeof insertStakeholderSchema>;
export type Stakeholder = typeof stakeholdersTable.$inferSelect;

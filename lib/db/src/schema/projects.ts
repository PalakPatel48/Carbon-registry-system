import { pgTable, serial, text, date, timestamp, real, integer, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const carbonOffsetTypeEnum = pgEnum("carbon_offset_type", ["mangrove", "seagrass", "coastal"]);
export const projectStatusEnum = pgEnum("project_status", ["pending", "verified", "active", "flagged"]);

export const projectsTable = pgTable("projects", {
  id: serial("id").primaryKey(),
  projectName: text("project_name").notNull(),
  location: text("location").notNull(),
  carbonOffsetType: carbonOffsetTypeEnum("carbon_offset_type").notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date"),
  status: projectStatusEnum("status").notNull().default("pending"),
  carbonCaptured: real("carbon_captured").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectStakeholdersTable = pgTable("project_stakeholders", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id").notNull().references(() => projectsTable.id),
  stakeholderId: integer("stakeholder_id").notNull(),
});

export const insertProjectSchema = createInsertSchema(projectsTable).omit({ id: true, createdAt: true, status: true });
export type InsertProject = z.infer<typeof insertProjectSchema>;
export type Project = typeof projectsTable.$inferSelect;
export type ProjectStakeholder = typeof projectStakeholdersTable.$inferSelect;

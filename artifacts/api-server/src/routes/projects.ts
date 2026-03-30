import { Router } from "express";
import { db } from "@workspace/db";
import { projectsTable, projectStakeholdersTable } from "@workspace/db/schema";
import { stakeholdersTable } from "@workspace/db/schema";
import { mrvDataTable } from "@workspace/db/schema";
import { votesTable } from "@workspace/db/schema";
import { eq, and, inArray, sql } from "drizzle-orm";
import {
  CreateProjectBody,
  ListProjectsQueryParams,
  GetProjectParams,
  UpdateProjectParams,
  UpdateProjectBody,
  GetDashboardStatsResponse,
} from "@workspace/api-zod";

const router = Router();

async function getProjectStakeholders(projectId: number): Promise<number[]> {
  const rows = await db
    .select({ stakeholderId: projectStakeholdersTable.stakeholderId })
    .from(projectStakeholdersTable)
    .where(eq(projectStakeholdersTable.projectId, projectId));
  return rows.map((r) => r.stakeholderId);
}

function formatProject(p: typeof projectsTable.$inferSelect, stakeholderIds: number[]) {
  return {
    id: p.id,
    projectName: p.projectName,
    location: p.location,
    carbonOffsetType: p.carbonOffsetType,
    startDate: p.startDate,
    endDate: p.endDate ?? null,
    status: p.status,
    carbonCaptured: p.carbonCaptured,
    stakeholderIds,
    createdAt: p.createdAt,
  };
}

router.post("/projects", async (req, res) => {
  const parsed = CreateProjectBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { projectName, location, carbonOffsetType, startDate, endDate, carbonCaptured, stakeholderIds } = parsed.data;

  try {
    const [project] = await db
      .insert(projectsTable)
      .values({
        projectName,
        location,
        carbonOffsetType,
        startDate,
        endDate: endDate ?? null,
        carbonCaptured: carbonCaptured ?? 0,
      })
      .returning();

    const sIds = stakeholderIds ?? [];
    if (sIds.length > 0) {
      await db.insert(projectStakeholdersTable).values(
        sIds.map((sid) => ({ projectId: project.id, stakeholderId: sid }))
      );
    }

    res.status(201).json(formatProject(project, sIds));
  } catch (err) {
    req.log.error({ err }, "Failed to create project");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/projects", async (req, res) => {
  const parsed = ListProjectsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { status } = parsed.data;

  const projects = await (status
    ? db.select().from(projectsTable).where(eq(projectsTable.status, status))
    : db.select().from(projectsTable));

  const result = await Promise.all(
    projects.map(async (p) => formatProject(p, await getProjectStakeholders(p.id)))
  );

  res.json(result);
});

router.get("/projects/:id", async (req, res) => {
  const parsed = GetProjectParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, parsed.data.id));

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const stakeholderIds = await getProjectStakeholders(project.id);
  res.json(formatProject(project, stakeholderIds));
});

router.put("/projects/:id", async (req, res) => {
  const paramsParsed = UpdateProjectParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = UpdateProjectBody.safeParse(req.body);

  if (!paramsParsed.success) {
    res.status(400).json({ error: paramsParsed.error.message });
    return;
  }
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const { id } = paramsParsed.data;
  const updates = bodyParsed.data;

  const setData: Partial<typeof projectsTable.$inferInsert> = {};
  if (updates.projectName !== undefined) setData.projectName = updates.projectName;
  if (updates.location !== undefined) setData.location = updates.location;
  if (updates.carbonOffsetType !== undefined) setData.carbonOffsetType = updates.carbonOffsetType;
  if (updates.startDate !== undefined) setData.startDate = updates.startDate;
  if (updates.endDate !== undefined) setData.endDate = updates.endDate ?? null;
  if (updates.status !== undefined) setData.status = updates.status;
  if (updates.carbonCaptured !== undefined) setData.carbonCaptured = updates.carbonCaptured;

  const [project] = await db.update(projectsTable).set(setData).where(eq(projectsTable.id, id)).returning();

  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  if (updates.stakeholderIds !== undefined) {
    await db.delete(projectStakeholdersTable).where(eq(projectStakeholdersTable.projectId, id));
    if (updates.stakeholderIds.length > 0) {
      await db.insert(projectStakeholdersTable).values(
        updates.stakeholderIds.map((sid) => ({ projectId: id, stakeholderId: sid }))
      );
    }
  }

  const stakeholderIds = await getProjectStakeholders(id);
  res.json(formatProject(project, stakeholderIds));
});

router.get("/stats", async (_req, res) => {
  const [projectStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      verified: sql<number>`count(*) filter (where ${projectsTable.status} = 'verified')::int`,
      flagged: sql<number>`count(*) filter (where ${projectsTable.status} = 'flagged')::int`,
      pending: sql<number>`count(*) filter (where ${projectsTable.status} = 'pending')::int`,
      active: sql<number>`count(*) filter (where ${projectsTable.status} = 'active')::int`,
      totalCarbon: sql<number>`coalesce(sum(${projectsTable.carbonCaptured}), 0)::float`,
    })
    .from(projectsTable);

  const [stakeholderCount] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(stakeholdersTable);

  const [mrvCount] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(mrvDataTable);

  const [voteCount] = await db
    .select({ total: sql<number>`count(*)::int` })
    .from(votesTable);

  const stats = GetDashboardStatsResponse.parse({
    totalProjects: projectStats.total,
    verifiedProjects: projectStats.verified,
    flaggedProjects: projectStats.flagged,
    pendingProjects: projectStats.pending,
    activeProjects: projectStats.active,
    totalCarbonCaptured: projectStats.totalCarbon,
    totalStakeholders: stakeholderCount.total,
    totalMrvEntries: mrvCount.total,
    totalVotes: voteCount.total,
  });

  res.json(stats);
});

export default router;

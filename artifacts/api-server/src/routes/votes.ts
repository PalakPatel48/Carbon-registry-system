import { Router } from "express";
import { db } from "@workspace/db";
import { votesTable, projectsTable } from "@workspace/db/schema";
import { eq, and, sql } from "drizzle-orm";
import { generateHash } from "../lib/hash";
import { SubmitVoteBody, SubmitVoteParams, ListVotesParams, GetVoteSummaryParams } from "@workspace/api-zod";

const router = Router();

async function recalculateProjectStatus(projectId: number) {
  const votes = await db.select().from(votesTable).where(eq(votesTable.projectId, projectId));

  if (votes.length === 0) return;

  const total = votes.length;
  const confirms = votes.filter((v) => v.voteType === "confirm").length;
  const flags = votes.filter((v) => v.voteType === "flag").length;

  const confirmPct = (confirms / total) * 100;
  const flagPct = (flags / total) * 100;

  let newStatus: "pending" | "verified" | "active" | "flagged" = "pending";

  if (flagPct >= 30) {
    newStatus = "flagged";
  } else if (confirmPct >= 70) {
    newStatus = "verified";
  } else {
    newStatus = "active";
  }

  await db.update(projectsTable).set({ status: newStatus }).where(eq(projectsTable.id, projectId));
}

router.post("/projects/:id/vote", async (req, res) => {
  const paramsParsed = SubmitVoteParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = SubmitVoteBody.safeParse(req.body);

  if (!paramsParsed.success) {
    res.status(400).json({ error: paramsParsed.error.message });
    return;
  }
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const projectId = paramsParsed.data.id;
  const { userId, voteType, comment } = bodyParsed.data;

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const existingVotes = await db
    .select()
    .from(votesTable)
    .where(and(eq(votesTable.projectId, projectId), eq(votesTable.userId, userId)));

  if (existingVotes.length > 0) {
    res.status(400).json({ error: "Stakeholder has already voted on this project" });
    return;
  }

  const timestamp = new Date().toISOString();
  const hash = generateHash({
    projectId,
    userId,
    voteType,
    comment: comment ?? null,
    timestamp,
  });

  const [vote] = await db
    .insert(votesTable)
    .values({
      projectId,
      userId,
      voteType,
      comment: comment ?? null,
      hash,
    })
    .returning();

  await recalculateProjectStatus(projectId);

  res.status(201).json({
    id: vote.id,
    projectId: vote.projectId,
    userId: vote.userId,
    voteType: vote.voteType,
    comment: vote.comment ?? null,
    hash: vote.hash,
    timestamp: vote.timestamp,
  });
});

router.get("/projects/:id/votes", async (req, res) => {
  const parsed = ListVotesParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const votes = await db.select().from(votesTable).where(eq(votesTable.projectId, parsed.data.id));

  res.json(
    votes.map((v) => ({
      id: v.id,
      projectId: v.projectId,
      userId: v.userId,
      voteType: v.voteType,
      comment: v.comment ?? null,
      hash: v.hash,
      timestamp: v.timestamp,
    }))
  );
});

router.get("/projects/:id/votes/summary", async (req, res) => {
  const parsed = GetVoteSummaryParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const projectId = parsed.data.id;

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const votes = await db.select().from(votesTable).where(eq(votesTable.projectId, projectId));

  const total = votes.length;
  const confirms = votes.filter((v) => v.voteType === "confirm").length;
  const flags = votes.filter((v) => v.voteType === "flag").length;

  res.json({
    projectId,
    totalVotes: total,
    confirmVotes: confirms,
    flagVotes: flags,
    confirmPercent: total > 0 ? Math.round((confirms / total) * 100 * 10) / 10 : 0,
    flagPercent: total > 0 ? Math.round((flags / total) * 100 * 10) / 10 : 0,
    projectStatus: project.status,
  });
});

export default router;

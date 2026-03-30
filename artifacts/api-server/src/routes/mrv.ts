import { Router } from "express";
import { db } from "@workspace/db";
import { mrvDataTable, projectsTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import { generateHash } from "../lib/hash";
import { SubmitMrvDataBody, SubmitMrvDataParams, GetMrvDataParams } from "@workspace/api-zod";

const router = Router();

router.post("/projects/:id/mrv", async (req, res) => {
  const paramsParsed = SubmitMrvDataParams.safeParse({ id: Number(req.params.id) });
  const bodyParsed = SubmitMrvDataBody.safeParse(req.body);

  if (!paramsParsed.success) {
    res.status(400).json({ error: paramsParsed.error.message });
    return;
  }
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const projectId = paramsParsed.data.id;

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!project) {
    res.status(404).json({ error: "Project not found" });
    return;
  }

  const { date, measurementData, submittedBy } = bodyParsed.data;

  const hash = generateHash({
    projectId,
    date,
    measurementData,
    timestamp: new Date().toISOString(),
  });

  const [mrv] = await db
    .insert(mrvDataTable)
    .values({
      projectId,
      date,
      measurementData,
      verifiedBy: submittedBy ? [submittedBy] : [],
      hash,
    })
    .returning();

  res.status(201).json({
    id: mrv.id,
    projectId: mrv.projectId,
    date: mrv.date,
    measurementData: mrv.measurementData,
    verifiedBy: mrv.verifiedBy as number[],
    hash: mrv.hash,
    createdAt: mrv.createdAt,
  });
});

router.get("/projects/:id/mrv", async (req, res) => {
  const parsed = GetMrvDataParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const mrvList = await db.select().from(mrvDataTable).where(eq(mrvDataTable.projectId, parsed.data.id));

  res.json(
    mrvList.map((m) => ({
      id: m.id,
      projectId: m.projectId,
      date: m.date,
      measurementData: m.measurementData,
      verifiedBy: m.verifiedBy as number[],
      hash: m.hash,
      createdAt: m.createdAt,
    }))
  );
});

export default router;

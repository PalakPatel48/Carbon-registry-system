import { Router } from "express";
import { db } from "@workspace/db";
import { stakeholdersTable } from "@workspace/db/schema";
import { eq } from "drizzle-orm";
import {
  RegisterStakeholderBody,
  ListStakeholdersQueryParams,
  GetStakeholderParams,
  VerifyStakeholderParams,
} from "@workspace/api-zod";

const router = Router();

router.post("/users/register", async (req, res) => {
  const parsed = RegisterStakeholderBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { name, type, email } = parsed.data;

  try {
    const [stakeholder] = await db
      .insert(stakeholdersTable)
      .values({ name, type, email })
      .returning();

    res.status(201).json({
      id: stakeholder.id,
      name: stakeholder.name,
      type: stakeholder.type,
      email: stakeholder.email,
      verified: stakeholder.verified,
      createdAt: stakeholder.createdAt,
    });
  } catch (err: unknown) {
    const error = err as { code?: string };
    if (error.code === "23505") {
      res.status(400).json({ error: "Email already registered" });
      return;
    }
    req.log.error({ err }, "Failed to register stakeholder");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/users", async (req, res) => {
  const parsed = ListStakeholdersQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { type, verified } = parsed.data;

  let query = db.select().from(stakeholdersTable);

  const conditions = [];
  if (type) conditions.push(eq(stakeholdersTable.type, type));
  if (verified !== undefined) conditions.push(eq(stakeholdersTable.verified, verified));

  const stakeholders = await (conditions.length > 0
    ? query.where(conditions.length === 1 ? conditions[0] : conditions[0])
    : query);

  res.json(
    stakeholders.map((s) => ({
      id: s.id,
      name: s.name,
      type: s.type,
      email: s.email,
      verified: s.verified,
      createdAt: s.createdAt,
    }))
  );
});

router.get("/users/:id", async (req, res) => {
  const parsed = GetStakeholderParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [stakeholder] = await db
    .select()
    .from(stakeholdersTable)
    .where(eq(stakeholdersTable.id, parsed.data.id));

  if (!stakeholder) {
    res.status(404).json({ error: "Stakeholder not found" });
    return;
  }

  res.json({
    id: stakeholder.id,
    name: stakeholder.name,
    type: stakeholder.type,
    email: stakeholder.email,
    verified: stakeholder.verified,
    createdAt: stakeholder.createdAt,
  });
});

router.put("/users/:id/verify", async (req, res) => {
  const parsed = VerifyStakeholderParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [stakeholder] = await db
    .update(stakeholdersTable)
    .set({ verified: true })
    .where(eq(stakeholdersTable.id, parsed.data.id))
    .returning();

  if (!stakeholder) {
    res.status(404).json({ error: "Stakeholder not found" });
    return;
  }

  res.json({
    id: stakeholder.id,
    name: stakeholder.name,
    type: stakeholder.type,
    email: stakeholder.email,
    verified: stakeholder.verified,
    createdAt: stakeholder.createdAt,
  });
});

export default router;

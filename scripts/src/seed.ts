import { db } from "@workspace/db";
import { stakeholdersTable, projectsTable, projectStakeholdersTable, mrvDataTable, votesTable } from "@workspace/db/schema";
import { createHash } from "crypto";

function hash(data: object): string {
  return createHash("sha256").update(JSON.stringify(data, Object.keys(data).sort())).digest("hex");
}

async function seed() {
  console.log("Seeding database...");

  const existingProjects = await db.select().from(projectsTable);
  if (existingProjects.length > 0) {
    console.log("Database already seeded, skipping.");
    process.exit(0);
  }

  const [s1, s2, s3, s4] = await db.insert(stakeholdersTable).values([
    { name: "OceanTech Corp", type: "company", email: "info@oceantech.com", verified: true },
    { name: "Blue Earth NGO", type: "NGO", email: "contact@blueearth.org", verified: true },
    { name: "Coastal Communities Alliance", type: "community", email: "cca@coastal.org", verified: false },
    { name: "SeaGreen Investments", type: "company", email: "invest@seagreen.com", verified: true },
  ]).returning();

  const [p1, p2, p3] = await db.insert(projectsTable).values([
    {
      projectName: "Sundarbans Mangrove Restoration",
      location: "Bangladesh / India",
      carbonOffsetType: "mangrove",
      startDate: "2023-01-15",
      endDate: "2028-01-15",
      status: "verified",
      carbonCaptured: 12450.5,
    },
    {
      projectName: "Gulf of Mexico Seagrass Recovery",
      location: "Gulf of Mexico, USA",
      carbonOffsetType: "seagrass",
      startDate: "2024-03-01",
      endDate: null,
      status: "active",
      carbonCaptured: 4320.0,
    },
    {
      projectName: "Philippine Coastal Blue Carbon",
      location: "Palawan, Philippines",
      carbonOffsetType: "coastal",
      startDate: "2024-07-01",
      endDate: "2029-07-01",
      status: "pending",
      carbonCaptured: 890.25,
    },
  ]).returning();

  await db.insert(projectStakeholdersTable).values([
    { projectId: p1.id, stakeholderId: s1.id },
    { projectId: p1.id, stakeholderId: s2.id },
    { projectId: p2.id, stakeholderId: s2.id },
    { projectId: p2.id, stakeholderId: s4.id },
    { projectId: p3.id, stakeholderId: s3.id },
  ]);

  const mrvEntries = await db.insert(mrvDataTable).values([
    {
      projectId: p1.id,
      date: "2024-01-15",
      measurementData: { biomass_kg_ha: 8500, co2_sequestered_tonnes: 4200, area_hectares: 450, method: "satellite_imagery" },
      verifiedBy: [s1.id, s2.id],
      hash: hash({ projectId: p1.id, date: "2024-01-15", ts: "2024-01-16T08:00:00Z" }),
    },
    {
      projectId: p1.id,
      date: "2024-06-15",
      measurementData: { biomass_kg_ha: 9200, co2_sequestered_tonnes: 5100, area_hectares: 455, method: "field_survey" },
      verifiedBy: [s1.id],
      hash: hash({ projectId: p1.id, date: "2024-06-15", ts: "2024-06-16T09:00:00Z" }),
    },
    {
      projectId: p2.id,
      date: "2024-08-01",
      measurementData: { seagrass_density_g_m2: 240, co2_sequestered_tonnes: 1800, area_hectares: 180, method: "drone_survey" },
      verifiedBy: [s4.id],
      hash: hash({ projectId: p2.id, date: "2024-08-01", ts: "2024-08-02T10:00:00Z" }),
    },
  ]).returning();

  await db.insert(votesTable).values([
    {
      projectId: p1.id,
      userId: s1.id,
      voteType: "confirm",
      comment: "Excellent progress on biomass restoration",
      hash: hash({ projectId: p1.id, userId: s1.id, voteType: "confirm", ts: "2024-02-01T08:00:00Z" }),
    },
    {
      projectId: p1.id,
      userId: s2.id,
      voteType: "confirm",
      comment: "Data verified through independent satellite imagery",
      hash: hash({ projectId: p1.id, userId: s2.id, voteType: "confirm", ts: "2024-02-02T10:00:00Z" }),
    },
    {
      projectId: p1.id,
      userId: s4.id,
      voteType: "confirm",
      comment: "Strong community involvement noted",
      hash: hash({ projectId: p1.id, userId: s4.id, voteType: "confirm", ts: "2024-02-03T14:00:00Z" }),
    },
    {
      projectId: p2.id,
      userId: s2.id,
      voteType: "confirm",
      comment: "Seagrass density improving as per baseline",
      hash: hash({ projectId: p2.id, userId: s2.id, voteType: "confirm", ts: "2024-09-01T11:00:00Z" }),
    },
    {
      projectId: p2.id,
      userId: s1.id,
      voteType: "flag",
      comment: "Measurement methodology needs review",
      hash: hash({ projectId: p2.id, userId: s1.id, voteType: "flag", ts: "2024-09-02T09:00:00Z" }),
    },
  ]);

  console.log("Seeding complete!");
  console.log(`  - ${4} stakeholders`);
  console.log(`  - ${3} projects`);
  console.log(`  - ${mrvEntries.length} MRV entries`);
  console.log(`  - ${5} votes`);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

import { createHash } from "crypto";

export function generateHash(data: object): string {
  const json = JSON.stringify(data, Object.keys(data).sort());
  return createHash("sha256").update(json).digest("hex");
}

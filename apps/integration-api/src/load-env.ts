import { existsSync, readFileSync } from "node:fs";
import { envAssignment } from "./env-assignment";

export function loadEnvFile(filePath: string): void {
  if (!existsSync(filePath)) {
    return;
  }

  for (const line of readFileSync(filePath, "utf8").split(/\r?\n/)) {
    applyAssignment(line);
  }
}

function applyAssignment(line: string): void {
  const assignment = envAssignment(line);
  if (!assignment || process.env[assignment.key] !== undefined) {
    return;
  }

  process.env[assignment.key] = assignment.value;
}

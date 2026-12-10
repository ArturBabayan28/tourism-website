export function envAssignment(line: string): { key: string; value: string } | null {
  const trimmed = line.trim();
  if (trimmed === "" || trimmed.startsWith("#")) {
    return null;
  }

  const body = trimmed.startsWith("export ") ? trimmed.slice("export ".length).trim() : trimmed;
  const separator = body.indexOf("=");
  if (separator <= 0) {
    return null;
  }

  const key = body.slice(0, separator).trim();
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) {
    return null;
  }

  return { key, value: stripQuotes(body.slice(separator + 1).trim()) };
}

function stripQuotes(value: string): string {
  const doubleQuoted = value.startsWith("\"") && value.endsWith("\"");
  const singleQuoted = value.startsWith("'") && value.endsWith("'");
  if ((doubleQuoted || singleQuoted) && value.length >= 2) {
    return value.slice(1, -1);
  }

  return value;
}

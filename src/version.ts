export interface GodotVersion {
  major: number;
  minor: number;
  patch: number;
}

export function parseGodotVersion(version: string): GodotVersion | null {
  const match = version.trim().match(/^(\d+)\.(\d+)(?:\.(\d+))?/);
  if (!match) return null;

  return {
    major: Number.parseInt(match[1], 10),
    minor: Number.parseInt(match[2], 10),
    patch: match[3] ? Number.parseInt(match[3], 10) : 0,
  };
}

export function isGodotVersionAtLeast(
  version: string,
  major: number,
  minor: number,
  patch = 0
): boolean {
  const parsed = parseGodotVersion(version);
  if (!parsed) return false;

  if (parsed.major !== major) return parsed.major > major;
  if (parsed.minor !== minor) return parsed.minor > minor;
  return parsed.patch >= patch;
}

export function supportsResourceUids(version: string): boolean {
  return isGodotVersionAtLeast(version, 4, 4);
}

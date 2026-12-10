export function kindLabel(kinds: readonly string[]): string {
  const specific = kinds.find((kind) => kind.length > 0 && kind !== "interesting_places");
  if (!specific) {
    return "";
  }

  return specific.split("_").join(" ");
}

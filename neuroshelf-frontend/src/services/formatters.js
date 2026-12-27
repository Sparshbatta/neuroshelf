export function formatFileSize(value) {
  if (value === null || value === undefined || value === "") return "—";

  // If it's already a formatted string like "10.3 KB" or "1.2 MB", keep it
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^\d+(\.\d+)?$/.test(trimmed)) {
      return trimmed;
    }
    value = Number(trimmed);
  }

  if (typeof value !== "number" || Number.isNaN(value) || value < 0) {
    return "—";
  }

  if (value < 1024) return `${value} B`;

  const kb = value / 1024;
  if (kb < 1024) {
    return `${kb >= 100 ? kb.toFixed(0) : kb.toFixed(1)} KB`;
  }

  const mb = kb / 1024;
  if (mb < 1024) {
    return `${mb >= 100 ? mb.toFixed(1) : mb.toFixed(2)} MB`;
  }

  const gb = mb / 1024;
  return `${gb.toFixed(2)} GB`;
}

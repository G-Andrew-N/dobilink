function normalizeDateOnly(value) {
  const dateOnly = String(value || "").split("T")[0];
  if (!dateOnly) return null;
  const date = new Date(`${dateOnly}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function addPeriodDuration(startDate, period) {
  if (!startDate) return null;

  const endDate = new Date(startDate);
  const normalizedPeriod = String(period || "").toLowerCase();

  if (normalizedPeriod.includes("day")) {
    endDate.setUTCDate(endDate.getUTCDate() + 1);
  } else if (normalizedPeriod.includes("week")) {
    endDate.setUTCDate(endDate.getUTCDate() + 7);
  } else if (normalizedPeriod.includes("month")) {
    endDate.setUTCMonth(endDate.getUTCMonth() + 1);
  } else {
    endDate.setUTCDate(endDate.getUTCDate() + 1);
  }

  return endDate;
}

export function buildScheduleWindow(startDate, period) {
  const start = normalizeDateOnly(startDate);
  if (!start) return null;

  const end = addPeriodDuration(start, period);
  if (!end) return null;

  return { start, end };
}

export function windowsOverlap(first, second) {
  if (!first || !second) return false;
  return first.start < second.end && second.start < first.end;
}

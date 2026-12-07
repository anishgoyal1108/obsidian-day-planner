import { emDash } from "../constants";
import type { RemoteTimeBlock } from "../time-block-types";

const htmlEntities: Record<string, string> = {
  "&nbsp;": " ",
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
};

/**
 * Calendar apps often put HTML in event descriptions. Keep the line breaks and
 * drop the markup.
 */
export function htmlToPlainText(html: string) {
  return html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(
      /&(?:nbsp|amp|lt|gt|quot|#39);/g,
      (entity) => htmlEntities[entity] ?? entity,
    )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * node-ical gives `{ params, val }` instead of a string when a property has
 * parameters, e.g. `DESCRIPTION;LANGUAGE=en-US:...`.
 */
function getText(value: unknown) {
  if (typeof value === "string") {
    return value;
  }

  if (
    value !== null &&
    typeof value === "object" &&
    "val" in value &&
    typeof value.val === "string"
  ) {
    return value.val;
  }

  return "";
}

function getTimeRange(
  timeBlock: RemoteTimeBlock & { durationMinutes?: number },
  timestampFormat: string,
) {
  if (timeBlock.isAllDayEvent) {
    return "all day";
  }

  const start = timeBlock.startTime;
  const end = start.clone().add(timeBlock.durationMinutes ?? 0, "minutes");

  return `${start.format(timestampFormat)}${emDash}${end.format(timestampFormat)}`;
}

export function getRemoteTimeBlockTooltip(
  timeBlock: RemoteTimeBlock & { durationMinutes?: number },
  timestampFormat: string,
) {
  const location = getText(timeBlock.location).trim();
  const description = htmlToPlainText(getText(timeBlock.description));

  return [
    getText(timeBlock.summary),
    getTimeRange(timeBlock, timestampFormat),
    location ? `📍 ${location}` : "",
    description ? `\n${description}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

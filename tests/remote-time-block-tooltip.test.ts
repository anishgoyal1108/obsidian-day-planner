import moment from "moment";
import { describe, expect, test } from "vitest";

import type { RemoteTimeBlock } from "../src/time-block-types";
import {
  getRemoteTimeBlockTooltip,
  htmlToPlainText,
} from "../src/util/remote-time-block-tooltip";

function createRemoteTimeBlock(
  props: Partial<RemoteTimeBlock> & { durationMinutes?: number } = {},
) {
  return {
    id: "1",
    source: "ical" as const,
    calendar: { name: "Test", url: "https://example.com", color: "#ff0000" },
    summary: "Weekly sync",
    rsvpStatus: "ACCEPTED" as const,
    startTime: moment("2024-09-26 10:00"),
    durationMinutes: 90,
    ...props,
  };
}

describe("htmlToPlainText", () => {
  test("keeps line breaks and drops tags", () => {
    expect(
      htmlToPlainText(
        "<p>Agenda:</p><ul><li>Intro</li><li><b>Demo</b></li></ul>Notes<br>here<br/>",
      ),
    ).toBe("Agenda:\nIntro\nDemo\nNotes\nhere");
  });

  test("decodes entities once", () => {
    expect(
      htmlToPlainText(
        "Q&amp;A &lt;b&gt; &quot;x&quot; &#39;y&#39;&nbsp;z &amp;lt;",
      ),
    ).toBe("Q&A <b> \"x\" 'y' z &lt;");
  });

  test("collapses runs of blank lines and trims", () => {
    expect(htmlToPlainText("\n\nOne<br><br><br><br>Two\n\n")).toBe(
      "One\n\nTwo",
    );
  });

  test("leaves plain text alone", () => {
    expect(htmlToPlainText("Bring a laptop")).toBe("Bring a laptop");
  });
});

describe("getRemoteTimeBlockTooltip", () => {
  test("shows the title, time range, location and description", () => {
    const timeBlock = createRemoteTimeBlock({
      location: "Room 101",
      description: "<p>Line one</p><p>Line two</p>",
    });

    expect(getRemoteTimeBlockTooltip(timeBlock, "HH:mm")).toBe(
      "Weekly sync\n10:00–11:30\n📍 Room 101\n\nLine one\nLine two",
    );
  });

  test("leaves out a missing location and description", () => {
    expect(getRemoteTimeBlockTooltip(createRemoteTimeBlock(), "HH:mm")).toBe(
      "Weekly sync\n10:00–11:30",
    );
  });

  test("says all day for all-day events", () => {
    const timeBlock = createRemoteTimeBlock({
      isAllDayEvent: true,
      location: "Office",
    });

    expect(getRemoteTimeBlockTooltip(timeBlock, "HH:mm")).toBe(
      "Weekly sync\nall day\n📍 Office",
    );
  });

  test("uses the timestamp format from settings", () => {
    expect(getRemoteTimeBlockTooltip(createRemoteTimeBlock(), "h:mm a")).toBe(
      "Weekly sync\n10:00 am–11:30 am",
    );
  });

  test("reads values that node-ical returns with parameters", () => {
    const timeBlock = createRemoteTimeBlock({
      location: { params: { LANGUAGE: "en-US" }, val: "Room 101" },
      description: { params: { LANGUAGE: "en-US" }, val: "Agenda<br>TBD" },
    } as unknown as Partial<RemoteTimeBlock>);

    expect(getRemoteTimeBlockTooltip(timeBlock, "HH:mm")).toBe(
      "Weekly sync\n10:00–11:30\n📍 Room 101\n\nAgenda\nTBD",
    );
  });
});

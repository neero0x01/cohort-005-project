import { describe, it, expect } from "vitest";
import {
  applyRosterView,
  DEFAULT_ROSTER_VIEW,
  parseRosterView,
  rosterStatus,
  ROSTER_STATUS_LABELS,
  ROSTER_STATUSES,
  sortRosterBy,
  toRosterSearchParams,
  type RosterStudent,
  type RosterView,
} from "../index";

function student(
  overrides: Partial<RosterStudent> & { name: string }
): RosterStudent {
  return {
    userId: 1,
    email: `${overrides.name.toLowerCase().replaceAll(" ", ".")}@example.com`,
    enrolledAt: "2026-01-01T00:00:00.000Z",
    completedAt: null,
    lapsed: false,
    progress: 0,
    quizScores: [],
    ...overrides,
  };
}

const view = (overrides: Partial<RosterView> = {}): RosterView => ({
  ...DEFAULT_ROSTER_VIEW,
  ...overrides,
});

describe("parseRosterView", () => {
  it("falls back to the defaults when no params are set", () => {
    expect(parseRosterView(new URLSearchParams())).toEqual(DEFAULT_ROSTER_VIEW);
  });

  it("falls back to the defaults when params are junk", () => {
    expect(
      parseRosterView(
        new URLSearchParams({
          status: "banana",
          sort: "quiz-scores",
          dir: "sideways",
        })
      )
    ).toEqual(DEFAULT_ROSTER_VIEW);
  });

  it("reads a full view from the params and keeps the query as typed", () => {
    // The query feeds a controlled input: trimming here would eat the space
    // before the second word of a name as it is typed.
    expect(
      parseRosterView(
        new URLSearchParams({
          q: "  ada  ",
          status: "in-progress",
          sort: "progress",
          dir: "desc",
        })
      )
    ).toEqual({
      query: "  ada  ",
      status: "in-progress",
      sort: "progress",
      direction: "desc",
    });
  });
});

describe("toRosterSearchParams", () => {
  it("writes no params for the default view", () => {
    expect(toRosterSearchParams(DEFAULT_ROSTER_VIEW).toString()).toBe("");
  });

  it("round-trips every non-default view through the parser", () => {
    const views: RosterView[] = [
      view({ query: "ada" }),
      view({ status: "completed" }),
      view({ sort: "enrolled" }),
      view({ sort: "progress", direction: "desc" }),
      view({ sort: "name", direction: "desc" }),
      view({
        query: "lovelace",
        status: "not-started",
        sort: "enrolled",
        direction: "desc",
      }),
    ];
    for (const v of views) {
      expect(parseRosterView(toRosterSearchParams(v))).toEqual(v);
    }
  });
});

describe("sortRosterBy", () => {
  it("sorts a new column ascending", () => {
    expect(sortRosterBy(view(), "progress")).toEqual(
      view({ sort: "progress", direction: "asc" })
    );
  });

  it("flips the direction of the column already sorted", () => {
    expect(
      sortRosterBy(view({ sort: "name", direction: "asc" }), "name")
    ).toEqual(view({ sort: "name", direction: "desc" }));
    expect(
      sortRosterBy(view({ sort: "name", direction: "desc" }), "name")
    ).toEqual(view({ sort: "name", direction: "asc" }));
  });

  it("keeps the filters when the sort changes", () => {
    expect(
      sortRosterBy(view({ query: "ada", status: "completed" }), "enrolled")
    ).toEqual(
      view({
        query: "ada",
        status: "completed",
        sort: "enrolled",
        direction: "asc",
      })
    );
  });
});

describe("rosterStatus", () => {
  it("is completed once the enrollment has a completedAt", () => {
    expect(
      rosterStatus(
        student({
          name: "A",
          completedAt: "2026-02-01T00:00:00.000Z",
          progress: 100,
        })
      )
    ).toBe("completed");
  });

  it("is in progress when lessons are done but the course is not", () => {
    expect(rosterStatus(student({ name: "A", progress: 40 }))).toBe(
      "in-progress"
    );
  });

  it("is not started with no progress and no completion", () => {
    expect(rosterStatus(student({ name: "A" }))).toBe("not-started");
  });

  it("is lapsed before any other status, even with progress", () => {
    expect(
      rosterStatus(
        student({ name: "A", lapsed: true, progress: 80, completedAt: null })
      )
    ).toBe("lapsed");
    expect(
      rosterStatus(student({ name: "A", lapsed: true, progress: 0 }))
    ).toBe("lapsed");
  });

  it("treats a completedAt over zero progress as completed", () => {
    expect(
      rosterStatus(
        student({
          name: "A",
          completedAt: "2026-02-01T00:00:00.000Z",
          progress: 0,
        })
      )
    ).toBe("completed");
  });

  it("has a non-empty label for every status", () => {
    for (const status of ROSTER_STATUSES) {
      expect(ROSTER_STATUS_LABELS[status]).toBeTruthy();
    }
  });
});

describe("applyRosterView", () => {
  const roster = [
    student({
      userId: 1,
      name: "Zelda Brooks",
      enrolledAt: "2026-03-01T00:00:00.000Z",
      progress: 50,
    }),
    student({
      userId: 2,
      name: "Ada Lovelace",
      email: "ada@analytical.dev",
      enrolledAt: "2026-01-01T00:00:00.000Z",
      completedAt: "2026-02-01T00:00:00.000Z",
      progress: 100,
    }),
    student({
      userId: 3,
      name: "Mary Keller",
      enrolledAt: "2026-02-01T00:00:00.000Z",
    }),
    student({
      userId: 4,
      name: "Grace Hopper",
      enrolledAt: "2025-11-01T00:00:00.000Z",
      lapsed: true,
      progress: 30,
    }),
  ];

  it("sorts by name by default", () => {
    expect(applyRosterView(roster, view()).map((s) => s.name)).toEqual([
      "Ada Lovelace",
      "Grace Hopper",
      "Mary Keller",
      "Zelda Brooks",
    ]);
  });

  it("filters by name and email, ignoring case", () => {
    expect(
      applyRosterView(roster, view({ query: "ZELDA" })).map((s) => s.name)
    ).toEqual(["Zelda Brooks"]);
    // Matches the name only, never the derived email — guards against the
    // case-normalization being dropped on either field.
    expect(
      applyRosterView(roster, view({ query: "lovelace" })).map((s) => s.name)
    ).toEqual(["Ada Lovelace"]);
    expect(
      applyRosterView(roster, view({ query: "ANALYTICAL" })).map((s) => s.name)
    ).toEqual(["Ada Lovelace"]);
    expect(applyRosterView(roster, view({ query: "nobody" }))).toEqual([]);
  });

  it("matches a multi-word query and ignores padding", () => {
    expect(
      applyRosterView(roster, view({ query: "ada lovelace" })).map(
        (s) => s.name
      )
    ).toEqual(["Ada Lovelace"]);
    expect(
      applyRosterView(roster, view({ query: "  zelda  " })).map((s) => s.name)
    ).toEqual(["Zelda Brooks"]);
  });

  it("filters by each status", () => {
    expect(
      applyRosterView(roster, view({ status: "completed" })).map((s) => s.name)
    ).toEqual(["Ada Lovelace"]);
    expect(
      applyRosterView(roster, view({ status: "in-progress" })).map(
        (s) => s.name
      )
    ).toEqual(["Zelda Brooks"]);
    expect(
      applyRosterView(roster, view({ status: "not-started" })).map(
        (s) => s.name
      )
    ).toEqual(["Mary Keller"]);
    expect(
      applyRosterView(roster, view({ status: "lapsed" })).map((s) => s.name)
    ).toEqual(["Grace Hopper"]);
  });

  it("sorts by enrolled date and by progress, both directions", () => {
    expect(
      applyRosterView(roster, view({ sort: "enrolled" })).map((s) => s.name)
    ).toEqual(["Grace Hopper", "Ada Lovelace", "Mary Keller", "Zelda Brooks"]);
    expect(
      applyRosterView(
        roster,
        view({ sort: "enrolled", direction: "desc" })
      ).map((s) => s.name)
    ).toEqual(["Zelda Brooks", "Mary Keller", "Ada Lovelace", "Grace Hopper"]);
    expect(
      applyRosterView(
        roster,
        view({ sort: "progress", direction: "desc" })
      ).map((s) => s.name)
    ).toEqual(["Ada Lovelace", "Zelda Brooks", "Grace Hopper", "Mary Keller"]);
  });

  it("sorts the filtered rows", () => {
    expect(
      applyRosterView(roster, view({ query: "e", sort: "progress" })).map(
        (s) => s.name
      )
    ).toEqual(["Mary Keller", "Grace Hopper", "Zelda Brooks", "Ada Lovelace"]);
  });

  it("orders names case-insensitively, keeping a stable order on ties", () => {
    const mixed = [
      student({ userId: 1, name: "alice" }),
      student({ userId: 2, name: "ALICE" }),
      student({ userId: 3, name: "Bob" }),
    ];
    expect(applyRosterView(mixed, view()).map((s) => s.userId)).toEqual([
      1, 2, 3,
    ]);
  });

  it("does not reorder the array it is given", () => {
    const input = [...roster];
    applyRosterView(input, view({ sort: "progress", direction: "desc" }));
    expect(input).toEqual(roster);
  });
});

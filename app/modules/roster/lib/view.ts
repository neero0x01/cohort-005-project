import { z } from "zod";

/**
 * One row of the Students tab roster. `progress` is the share of the course's
 * lessons the student has completed, 0–100.
 */
export type RosterQuizScore = {
  quizId: number;
  quizTitle: string;
  lessonTitle: string;
  bestScore: number | null;
  passed: boolean | null;
};

export type RosterStudent = {
  userId: number;
  name: string;
  email: string;
  enrolledAt: string;
  completedAt: string | null;
  // Lapsed students lost their Enrollment but kept their progress; their
  // purchase date stands in for enrolledAt.
  lapsed: boolean;
  progress: number;
  quizScores: RosterQuizScore[];
};

export const ROSTER_STATUSES = [
  "not-started",
  "in-progress",
  "completed",
  "lapsed",
] as const;
export type RosterStatus = (typeof ROSTER_STATUSES)[number];

export const ROSTER_STATUS_LABELS: Record<RosterStatus, string> = {
  "not-started": "Not Started",
  "in-progress": "In Progress",
  completed: "Completed",
  lapsed: "Lapsed",
};

export const ROSTER_SORT_KEYS = ["name", "enrolled", "progress"] as const;
export type RosterSortKey = (typeof ROSTER_SORT_KEYS)[number];
export type RosterSortDirection = "asc" | "desc";

export type RosterStatusFilter = RosterStatus | "all";

export type RosterView = {
  query: string;
  status: RosterStatusFilter;
  sort: RosterSortKey;
  direction: RosterSortDirection;
};

export const DEFAULT_ROSTER_VIEW: RosterView = {
  query: "",
  status: "all",
  sort: "name",
  direction: "asc",
};

// No trim: the value feeds a controlled input, and a trimmed parse would eat
// the space before the second word of a name as it is typed.
const querySchema = z.string().max(200).catch("");
const statusSchema = z
  .enum(["all", ...ROSTER_STATUSES])
  .catch(DEFAULT_ROSTER_VIEW.status);
const sortSchema = z.enum(ROSTER_SORT_KEYS).catch(DEFAULT_ROSTER_VIEW.sort);
const directionSchema = z
  .enum(["asc", "desc"])
  .catch(DEFAULT_ROSTER_VIEW.direction);

/**
 * The roster view described by the page's search params. Any param that is
 * missing or junk falls back to its default, so a shared or edited URL can
 * never break the page.
 */
export function parseRosterView(searchParams: URLSearchParams): RosterView {
  return {
    query: querySchema.parse(searchParams.get("q")),
    status: statusSchema.parse(searchParams.get("status")),
    sort: sortSchema.parse(searchParams.get("sort")),
    direction: directionSchema.parse(searchParams.get("dir")),
  };
}

/**
 * The params a view needs in the URL — defaults are left out, so the address
 * bar stays clean until the instructor actually filters or sorts.
 */
export function toRosterSearchParams(view: RosterView): URLSearchParams {
  const params = new URLSearchParams();
  if (view.query !== DEFAULT_ROSTER_VIEW.query) {
    params.set("q", view.query);
  }
  if (view.status !== DEFAULT_ROSTER_VIEW.status) {
    params.set("status", view.status);
  }
  if (view.sort !== DEFAULT_ROSTER_VIEW.sort || view.direction !== "asc") {
    params.set("sort", view.sort);
  }
  if (view.direction !== DEFAULT_ROSTER_VIEW.direction) {
    params.set("dir", view.direction);
  }
  return params;
}

/**
 * The view a click on a column header produces: the column that is already
 * sorted flips direction; any other column starts ascending.
 */
export function sortRosterBy(
  view: RosterView,
  sort: RosterSortKey
): RosterView {
  return view.sort === sort
    ? { ...view, direction: view.direction === "asc" ? "desc" : "asc" }
    : { ...view, sort, direction: "asc" };
}

/**
 * The status the roster shows for a student, derived from the enrollment
 * and progress it already holds.
 */
export function rosterStatus(
  student: Pick<RosterStudent, "completedAt" | "progress" | "lapsed">
): RosterStatus {
  if (student.lapsed) return "lapsed";
  if (student.completedAt) return "completed";
  if (student.progress > 0) return "in-progress";
  return "not-started";
}

const collator = new Intl.Collator("en", { sensitivity: "base" });

function compareStudents(
  a: RosterStudent,
  b: RosterStudent,
  sort: RosterSortKey
): number {
  switch (sort) {
    case "enrolled":
      return a.enrolledAt.localeCompare(b.enrolledAt);
    case "progress":
      return a.progress - b.progress;
    case "name":
      return collator.compare(a.name, b.name);
  }
}

/**
 * The rows the table renders: students matching the text and status filters,
 * in the view's order. The input array is left alone.
 */
export function applyRosterView(
  students: readonly RosterStudent[],
  view: RosterView
): RosterStudent[] {
  const query = view.query.trim().toLowerCase();
  const filtered = students.filter((student) => {
    if (view.status !== "all" && rosterStatus(student) !== view.status) {
      return false;
    }
    return (
      query === "" ||
      student.name.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query)
    );
  });
  const sign = view.direction === "desc" ? -1 : 1;
  return filtered.sort((a, b) => compareStudents(a, b, view.sort) * sign);
}

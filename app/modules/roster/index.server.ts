import { db } from "~/db";
import { listCourseRoster, type Db } from "./lib/data";

/**
 * The Students tab roster bound to a database. The app uses `roster`, which
 * reads the app database; tests build their own against a test database.
 */
export function createRoster(database: Db) {
  return {
    /**
     * Every row of a course's Students tab: one per enrollment, with progress
     * and best quiz scores, plus the number of quizzes shown as columns.
     */
    list(courseId: number) {
      return listCourseRoster(database, courseId);
    },
  };
}

// Pure so a route importing this only for its loader doesn't pull the
// database into the client bundle (see `~/db`).
export const roster = /* @__PURE__ */ createRoster(db);

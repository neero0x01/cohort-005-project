import { db } from "~/db";
import {
  getLandingPage,
  type Db,
  type LandingPageData,
} from "./lib/landing-page";

export type {
  FeaturedCourse,
  LandingPageData,
  StudentFace,
} from "./lib/landing-page";

/**
 * The landing page's data, bound to a database. The app uses
 * `landingPage`, which reads the app database; tests build their own
 * against a test database.
 */
export function createLandingPage(database: Db) {
  return {
    /**
     * The newest published courses (up to `featuredLimit`), the stats-band
     * totals and a sample of students for the hero's proof row — four
     * queries total.
     */
    get(featuredLimit = 3): LandingPageData {
      return getLandingPage(database, featuredLimit);
    },
  };
}

// Pure so a route importing this only for its loader doesn't pull the
// database into the client bundle (see `~/db`).
export const landingPage = /* @__PURE__ */ createLandingPage(db);

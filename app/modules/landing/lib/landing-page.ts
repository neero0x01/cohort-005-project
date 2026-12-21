import { count, desc, eq, inArray } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "~/db/schema";
import {
  CourseStatus,
  UserRole,
  categories,
  courses,
  lessons,
  modules,
  users,
} from "~/db/schema";

export type Db = BetterSQLite3Database<typeof schema>;

export type FeaturedCourse = {
  id: number;
  title: string;
  slug: string;
  description: string;
  coverImageUrl: string | null;
  instructorName: string;
  instructorAvatarUrl: string | null;
  categoryName: string;
  lessonCount: number;
};

export type StudentFace = {
  id: number;
  name: string;
  avatarUrl: string | null;
};

export type LandingPageData = {
  featuredCourses: FeaturedCourse[];
  totalCourses: number;
  totalCategories: number;
  studentCount: number;
  studentFaces: StudentFace[];
};

const STUDENT_FACE_LIMIT = 5;

function getFeaturedCourses(db: Db, limit: number): FeaturedCourse[] {
  const featured = db
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      description: courses.description,
      coverImageUrl: courses.coverImageUrl,
      instructorName: users.name,
      instructorAvatarUrl: users.avatarUrl,
      categoryName: categories.name,
    })
    .from(courses)
    .innerJoin(users, eq(courses.instructorId, users.id))
    .innerJoin(categories, eq(courses.categoryId, categories.id))
    .where(eq(courses.status, CourseStatus.Published))
    .orderBy(desc(courses.createdAt))
    .limit(limit)
    .all();

  // One grouped query for every featured course — never one query per
  // course. `inArray` on an empty list emits `false`, so an empty catalogue
  // costs the same single query.
  const lessonCounts = db
    .select({ courseId: modules.courseId, lessonCount: count() })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .where(
      inArray(
        modules.courseId,
        featured.map((course) => course.id)
      )
    )
    .groupBy(modules.courseId)
    .all();
  const lessonCountByCourse = new Map(
    lessonCounts.map((row) => [row.courseId, row.lessonCount])
  );

  return featured.map((course) => ({
    ...course,
    lessonCount: lessonCountByCourse.get(course.id) ?? 0,
  }));
}

// A count query always returns exactly one row, so the destructure is safe.
function getTotals(db: Db) {
  const [courseRow] = db
    .select({ value: count() })
    .from(courses)
    .where(eq(courses.status, CourseStatus.Published))
    .all();
  const [categoryRow] = db.select({ value: count() }).from(categories).all();
  const [studentRow] = db
    .select({ value: count() })
    .from(users)
    .where(eq(users.role, UserRole.Student))
    .all();
  return {
    totalCourses: courseRow.value,
    totalCategories: categoryRow.value,
    studentCount: studentRow.value,
  };
}

function getStudentFaces(db: Db): StudentFace[] {
  return db
    .select({ id: users.id, name: users.name, avatarUrl: users.avatarUrl })
    .from(users)
    .where(eq(users.role, UserRole.Student))
    .orderBy(desc(users.createdAt))
    .limit(STUDENT_FACE_LIMIT)
    .all();
}

/**
 * Everything the landing page shows: the newest published courses with
 * their lesson counts, the headline totals for the stats band, and a
 * handful of students for the "join N students" proof row.
 */
export function getLandingPage(db: Db, featuredLimit = 3): LandingPageData {
  return {
    featuredCourses: getFeaturedCourses(db, featuredLimit),
    ...getTotals(db),
    studentFaces: getStudentFaces(db),
  };
}

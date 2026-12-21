import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { CourseStatus, UserRole } from "~/db/schema";
import { markdown } from "~/lib/text";
import { createLandingPage } from "../index.server";

const NOON = "2026-10-06T12:00:00.000Z";

let db: TestDb;
let instructor: typeof schema.users.$inferSelect;
let categoryId: number;
let landingPage: ReturnType<typeof createLandingPage>;

beforeEach(() => {
  db = createTestDb();
  const base = seedBaseData(db);
  instructor = base.instructor;
  categoryId = base.category.id;
  landingPage = createLandingPage(db);
});

// Rows go in directly: no module writes courses, modules or lessons yet, so
// the fixtures live here where a schema change touches only this block.

let fixtureCounter = 0;

function addUser(
  name: string,
  role = UserRole.Student,
  avatarUrl: string | null = null
) {
  fixtureCounter += 1;
  return db
    .insert(schema.users)
    .values({
      name,
      email: `user-${fixtureCounter}@example.com`,
      role,
      avatarUrl,
    })
    .returning()
    .get();
}

function addCourse(
  title: string,
  {
    status = CourseStatus.Published,
    createdAt = NOON,
  }: { status?: CourseStatus; createdAt?: string } = {}
) {
  fixtureCounter += 1;
  return db
    .insert(schema.courses)
    .values({
      title,
      slug: `course-${fixtureCounter}`,
      description: `${title} description`,
      salesCopy: markdown(`## ${title}`),
      instructorId: instructor.id,
      categoryId,
      status,
      createdAt,
      updatedAt: createdAt,
    })
    .returning()
    .get();
}

function addModule(courseId: number, title: string, position: number) {
  return db
    .insert(schema.modules)
    .values({ courseId, title, position })
    .returning()
    .get();
}

function addLesson(moduleId: number, title: string, position: number) {
  return db
    .insert(schema.lessons)
    .values({ moduleId, title, position })
    .returning()
    .get();
}

describe("getLandingPage", () => {
  it("features only published courses, newest first, capped at the limit", () => {
    // Year-2100 dates keep these fixtures ahead of the seed course, whose
    // createdAt is the real "now".
    addCourse("Oldest", { createdAt: "2100-01-01T12:00:00.000Z" });
    addCourse("Newest", { createdAt: "2100-01-05T12:00:00.000Z" });
    addCourse("Hidden", {
      status: CourseStatus.Draft,
      createdAt: "2100-01-06T12:00:00.000Z",
    });

    const { featuredCourses } = landingPage.get(2);

    expect(featuredCourses.map((c) => c.title)).toEqual(["Newest", "Oldest"]);
  });

  it("counts a course's lessons across all of its modules", () => {
    const course = addCourse("Counted", {
      createdAt: "2100-01-01T12:00:00.000Z",
    });
    const moduleOne = addModule(course.id, "Part one", 1);
    const moduleTwo = addModule(course.id, "Part two", 2);
    addLesson(moduleOne.id, "Lesson A", 1);
    addLesson(moduleOne.id, "Lesson B", 2);
    addLesson(moduleTwo.id, "Lesson C", 1);

    const { featuredCourses } = landingPage.get(1);

    expect(featuredCourses[0].title).toBe("Counted");
    expect(featuredCourses[0].lessonCount).toBe(3);
  });

  it("counts only published courses and only students in the totals", () => {
    addCourse("Draft", { status: CourseStatus.Draft });
    addUser("Amy Admin", UserRole.Admin);
    addUser("Ivy Instructor", UserRole.Instructor);
    addUser("Sam Student");

    const page = landingPage.get();

    expect(page.totalCourses).toBe(1); // the seed course; the draft is hidden
    expect(page.studentCount).toBe(2); // the seed student + Sam Student
  });

  it("shows an empty catalogue as zeroes, not an error", () => {
    const page = createLandingPage(createTestDb()).get();

    expect(page.featuredCourses).toEqual([]);
    expect(page.totalCourses).toBe(0);
    expect(page.totalCategories).toBe(0);
    expect(page.studentCount).toBe(0);
    expect(page.studentFaces).toEqual([]);
  });

  it("samples the newest students for the proof row, up to five", () => {
    for (let i = 1; i <= 6; i += 1) {
      addUser(`Student ${i}`);
    }
    addUser("Not Shown", UserRole.Instructor);

    const { studentFaces } = landingPage.get();

    expect(studentFaces).toHaveLength(5);
    expect(studentFaces.every((f) => f.name !== "Not Shown")).toBe(true);
  });
});

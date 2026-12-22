import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { LessonProgressStatus, UserRole } from "~/db/schema";
import { markdown } from "~/lib/text";
import { createRoster } from "../index.server";

let db: TestDb;
let course: typeof schema.courses.$inferSelect;

beforeEach(() => {
  db = createTestDb();
  course = seedBaseData(db).course;
});

// ─── Fixtures ───
// The roster module only reads; nothing else writes these tables, so rows go
// in directly. Kept in one place so a schema change touches only this block.

function addUser(name: string) {
  return db
    .insert(schema.users)
    .values({
      name,
      email: `${name.toLowerCase().replaceAll(" ", ".")}@example.com`,
      role: UserRole.Student,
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

function enroll(
  userId: number,
  courseId: number,
  completedAt: string | null = null
) {
  db.insert(schema.enrollments)
    .values({
      userId,
      courseId,
      enrolledAt: "2026-01-01T00:00:00.000Z",
      completedAt,
    })
    .run();
}

function progress(
  userId: number,
  lessonId: number,
  status: LessonProgressStatus
) {
  db.insert(schema.lessonProgress).values({ userId, lessonId, status }).run();
}

function addQuiz(lessonId: number, title: string, passingScore = 0.7) {
  return db
    .insert(schema.quizzes)
    .values({ lessonId, title, passingScore })
    .returning()
    .get();
}

function attempt(
  userId: number,
  quizId: number,
  result: { score: number; passed: boolean }
) {
  db.insert(schema.quizAttempts)
    .values({ userId, quizId, score: result.score, passed: result.passed })
    .run();
}

// ─── Tests ───

describe("listCourseRoster", () => {
  it("lists every enrolled student with their name and email", () => {
    const alice = addUser("Alice Solo");
    const bob = addUser("Bob Buyer");
    enroll(alice.id, course.id);
    enroll(bob.id, course.id, "2026-02-01T00:00:00.000Z");

    const { students, quizCount } = createRoster(db).list(course.id);

    expect(quizCount).toBe(0);
    expect(students).toEqual([
      {
        userId: alice.id,
        name: "Alice Solo",
        email: "alice.solo@example.com",
        enrolledAt: "2026-01-01T00:00:00.000Z",
        completedAt: null,
        progress: 0,
        quizScores: [],
      },
      {
        userId: bob.id,
        name: "Bob Buyer",
        email: "bob.buyer@example.com",
        enrolledAt: "2026-01-01T00:00:00.000Z",
        completedAt: "2026-02-01T00:00:00.000Z",
        progress: 0,
        quizScores: [],
      },
    ]);
  });

  it("is empty for a course with no enrollments", () => {
    expect(createRoster(db).list(course.id)).toEqual({
      students: [],
      quizCount: 0,
    });
  });

  it("counts only lessons completed in this course toward progress", () => {
    const mod = addModule(course.id, "Basics", 1);
    const lessonOne = addLesson(mod.id, "One", 1);
    const lessonTwo = addLesson(mod.id, "Two", 2);
    const otherCourse = db
      .insert(schema.courses)
      .values({
        title: "Other",
        slug: "other",
        description: "Other",
        salesCopy: markdown("Other"),
        instructorId: course.instructorId,
        categoryId: course.categoryId,
        status: schema.CourseStatus.Published,
      })
      .returning()
      .get();
    const otherMod = addModule(otherCourse.id, "Else", 1);
    const otherLesson = addLesson(otherMod.id, "Elsewhere", 1);

    const alice = addUser("Alice Solo");
    enroll(alice.id, course.id);
    progress(alice.id, lessonOne.id, LessonProgressStatus.Completed);
    progress(alice.id, lessonTwo.id, LessonProgressStatus.InProgress);
    progress(alice.id, otherLesson.id, LessonProgressStatus.Completed);

    const { students } = createRoster(db).list(course.id);

    expect(students[0].progress).toBe(50);
  });

  it("shows the best score a student has on each course quiz", () => {
    const mod = addModule(course.id, "Basics", 1);
    const lesson = addLesson(mod.id, "One", 1);
    addLesson(mod.id, "Two", 2);
    const quiz = addQuiz(lesson.id, "Quiz One");
    addQuiz(lesson.id, "Quiz Two");

    const alice = addUser("Alice Solo");
    const bob = addUser("Bob Buyer");
    const carol = addUser("Carol Call");
    enroll(alice.id, course.id);
    enroll(bob.id, course.id);
    enroll(carol.id, course.id);
    // Alice's attempts arrive best-first, Carol's worst-first: the best score
    // must win regardless of attempt order.
    attempt(alice.id, quiz.id, { score: 0.9, passed: true });
    attempt(alice.id, quiz.id, { score: 0.4, passed: false });
    attempt(carol.id, quiz.id, { score: 0.4, passed: false });
    attempt(carol.id, quiz.id, { score: 0.9, passed: true });
    // On a tied score the earlier attempt stands.
    attempt(carol.id, quiz.id, { score: 0.9, passed: false });

    const { students, quizCount } = createRoster(db).list(course.id);

    expect(quizCount).toBe(1);
    const aliceScores = students.find((s) => s.userId === alice.id)?.quizScores;
    expect(aliceScores).toEqual([
      {
        quizId: quiz.id,
        quizTitle: "Quiz One",
        lessonTitle: "One",
        bestScore: 0.9,
        passed: true,
      },
    ]);
    const carolScores = students.find((s) => s.userId === carol.id)?.quizScores;
    expect(carolScores).toEqual([
      {
        quizId: quiz.id,
        quizTitle: "Quiz One",
        lessonTitle: "One",
        bestScore: 0.9,
        passed: true,
      },
    ]);
    const bobScores = students.find((s) => s.userId === bob.id)?.quizScores;
    expect(bobScores).toEqual([
      {
        quizId: quiz.id,
        quizTitle: "Quiz One",
        lessonTitle: "One",
        bestScore: null,
        passed: null,
      },
    ]);
  });
});

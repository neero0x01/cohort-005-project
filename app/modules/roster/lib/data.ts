import { and, eq, inArray, max, sql } from "drizzle-orm";
import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import * as schema from "~/db/schema";
import {
  enrollments,
  lessonProgress,
  lessons,
  LessonProgressStatus,
  modules,
  purchases,
  quizAttempts,
  quizzes,
  users,
} from "~/db/schema";
import type { RosterStudent } from "./view";

export type Db = BetterSQLite3Database<typeof schema>;

type RosterEnrollment = {
  userId: number;
  enrolledAt: string;
  completedAt: string | null;
  lapsed: boolean;
};

function listEnrolled(db: Db, courseId: number): RosterEnrollment[] {
  return db
    .select({
      userId: enrollments.userId,
      enrolledAt: enrollments.enrolledAt,
      completedAt: enrollments.completedAt,
    })
    .from(enrollments)
    .where(eq(enrollments.courseId, courseId))
    .all()
    .map((row) => ({ ...row, lapsed: false }));
}

/**
 * Students who kept their progress after their Enrollment ended. With no
 * Enrollment to point at, their latest purchase date stands in for
 * `enrolledAt`.
 */
function listLapsed(
  db: Db,
  args: { courseId: number; enrolledUserIds: number[]; lessonIds: number[] }
): RosterEnrollment[] {
  const { courseId, enrolledUserIds, lessonIds } = args;
  if (lessonIds.length === 0) return [];

  const lapsedUserIds = db
    .selectDistinct({ userId: lessonProgress.userId })
    .from(lessonProgress)
    .where(inArray(lessonProgress.lessonId, lessonIds))
    .all()
    .map((row) => row.userId)
    .filter((userId) => !enrolledUserIds.includes(userId));

  if (lapsedUserIds.length === 0) return [];

  return db
    .select({
      userId: purchases.userId,
      enrolledAt: max(purchases.createdAt),
    })
    .from(purchases)
    .where(
      and(
        eq(purchases.courseId, courseId),
        inArray(purchases.userId, lapsedUserIds)
      )
    )
    .groupBy(purchases.userId)
    .all()
    .map((row) => ({
      userId: row.userId,
      enrolledAt: row.enrolledAt ?? "",
      completedAt: null,
      lapsed: true,
    }));
}

type CourseLesson = { id: number; title: string };

/** The course's lessons in module-then-lesson order. */
function listCourseLessons(db: Db, courseId: number): CourseLesson[] {
  return db
    .select({ id: lessons.id, title: lessons.title })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .where(eq(modules.courseId, courseId))
    .orderBy(modules.position, lessons.position)
    .all();
}

type LessonQuiz = { quizId: number; quizTitle: string; lessonTitle: string };

/** The first quiz of each given lesson, keeping the lessons' order. */
function listLessonQuizzes(
  db: Db,
  courseLessons: CourseLesson[]
): LessonQuiz[] {
  if (courseLessons.length === 0) return [];

  const quizRows = db
    .select({
      id: quizzes.id,
      title: quizzes.title,
      lessonId: quizzes.lessonId,
    })
    .from(quizzes)
    .where(
      inArray(
        quizzes.lessonId,
        courseLessons.map((lesson) => lesson.id)
      )
    )
    .all();
  const firstQuizByLesson = new Map<number, (typeof quizRows)[number]>();
  for (const quiz of quizRows) {
    if (!firstQuizByLesson.has(quiz.lessonId)) {
      firstQuizByLesson.set(quiz.lessonId, quiz);
    }
  }

  return courseLessons.flatMap((lesson) => {
    const quiz = firstQuizByLesson.get(lesson.id);
    return quiz
      ? [{ quizId: quiz.id, quizTitle: quiz.title, lessonTitle: lesson.title }]
      : [];
  });
}

/** Completed progress rows per student across the course's lessons. */
function listCompletedCounts(
  db: Db,
  userIds: number[],
  lessonIds: number[]
): Map<number, number> {
  if (userIds.length === 0 || lessonIds.length === 0) return new Map();

  const rows = db
    .select({ userId: lessonProgress.userId, count: sql<number>`count(*)` })
    .from(lessonProgress)
    .where(
      and(
        inArray(lessonProgress.userId, userIds),
        eq(lessonProgress.status, LessonProgressStatus.Completed),
        inArray(lessonProgress.lessonId, lessonIds)
      )
    )
    .groupBy(lessonProgress.userId)
    .all();
  return new Map(rows.map((row) => [row.userId, row.count]));
}

/** Each student's highest-scoring attempt on each of the course's quizzes. */
function listBestAttempts(
  db: Db,
  userIds: number[],
  quizIds: number[]
): Map<string, { score: number; passed: boolean }> {
  const best = new Map<string, { score: number; passed: boolean }>();
  if (userIds.length === 0 || quizIds.length === 0) return best;

  const attempts = db
    .select({
      userId: quizAttempts.userId,
      quizId: quizAttempts.quizId,
      score: quizAttempts.score,
      passed: quizAttempts.passed,
    })
    .from(quizAttempts)
    .where(
      and(
        inArray(quizAttempts.userId, userIds),
        inArray(quizAttempts.quizId, quizIds)
      )
    )
    .all();
  for (const attempt of attempts) {
    const key = `${attempt.userId}:${attempt.quizId}`;
    const current = best.get(key);
    if (!current || attempt.score > current.score) {
      best.set(key, { score: attempt.score, passed: attempt.passed });
    }
  }
  return best;
}

/**
 * Who counts as a student of the course: every enrollment plus every lapsed
 * student. `list` and `count` share it so the two can never disagree about
 * who is on the roster.
 */
function listRosterEnrollments(
  db: Db,
  courseId: number
): { rows: RosterEnrollment[]; lessons: CourseLesson[] } {
  const enrolled = listEnrolled(db, courseId);
  const lessons = listCourseLessons(db, courseId);
  const rows = [
    ...enrolled,
    ...listLapsed(db, {
      courseId,
      enrolledUserIds: enrolled.map((enrollment) => enrollment.userId),
      lessonIds: lessons.map((lesson) => lesson.id),
    }),
  ];
  return { rows, lessons };
}

/**
 * The whole roster for a course: one row per enrollment plus one per lapsed
 * student, each with progress and the best score on each of the course's
 * quizzes. A fixed handful of queries however many students the course has —
 * progress and quiz attempts are fetched for the roster at once, never per
 * student.
 */
export function listCourseRoster(
  db: Db,
  courseId: number
): { students: RosterStudent[]; quizCount: number } {
  const { rows: rosterRows, lessons } = listRosterEnrollments(db, courseId);
  const userIds = rosterRows.map((enrollment) => enrollment.userId);
  const lessonIds = lessons.map((lesson) => lesson.id);

  const studentUsers = userIds.length
    ? db
        .select({ id: users.id, name: users.name, email: users.email })
        .from(users)
        .where(inArray(users.id, userIds))
        .all()
    : [];
  const userById = new Map(studentUsers.map((user) => [user.id, user]));

  const lessonQuizzes = listLessonQuizzes(db, lessons);
  const completedByUser = listCompletedCounts(db, userIds, lessonIds);
  const bestAttempts = listBestAttempts(
    db,
    userIds,
    lessonQuizzes.map((quiz) => quiz.quizId)
  );

  const students = rosterRows.map((enrollment) =>
    rosterRow(enrollment, userById.get(enrollment.userId), {
      lessonCount: lessonIds.length,
      completed: completedByUser.get(enrollment.userId) ?? 0,
      lessonQuizzes,
      bestAttempts,
    })
  );

  return { students, quizCount: lessonQuizzes.length };
}

/**
 * How many rows `listCourseRoster` would return, without building them —
 * for callers that only need a headcount.
 */
export function countCourseRoster(db: Db, courseId: number): number {
  return listRosterEnrollments(db, courseId).rows.length;
}

function rosterRow(
  enrollment: RosterEnrollment,
  student: { name: string; email: string } | undefined,
  figures: {
    lessonCount: number;
    completed: number;
    lessonQuizzes: LessonQuiz[];
    bestAttempts: Map<string, { score: number; passed: boolean }>;
  }
): RosterStudent {
  const { lessonCount, completed, lessonQuizzes, bestAttempts } = figures;
  const progress =
    lessonCount === 0 ? 0 : Math.round((completed / lessonCount) * 100);
  const quizScores = lessonQuizzes.map((quiz) => {
    const best = bestAttempts.get(`${enrollment.userId}:${quiz.quizId}`);
    return {
      quizId: quiz.quizId,
      quizTitle: quiz.quizTitle,
      lessonTitle: quiz.lessonTitle,
      bestScore: best?.score ?? null,
      passed: best?.passed ?? null,
    };
  });
  return {
    userId: enrollment.userId,
    name: student?.name ?? "Unknown",
    email: student?.email ?? "",
    enrolledAt: enrollment.enrolledAt,
    completedAt: enrollment.completedAt,
    lapsed: enrollment.lapsed,
    progress,
    quizScores,
  };
}

import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import * as schema from "~/db/schema";
import { CourseStatus } from "~/db/schema";
import { markdown } from "~/lib/text";
import { createCourseEditor } from "../index.server";

let db: TestDb;
let base: ReturnType<typeof seedBaseData>;
let course: typeof schema.courses.$inferSelect;
let editor: ReturnType<typeof createCourseEditor>;

beforeEach(() => {
  db = createTestDb();
  base = seedBaseData(db);
  course = base.course;
  editor = createCourseEditor(db);
});

function enroll(userId: number, courseId: number) {
  db.insert(schema.enrollments).values({ userId, courseId }).run();
}

describe("getCourseWithDetails", () => {
  it("is null for a course that does not exist", () => {
    expect(editor.getCourseWithDetails(9999)).toBeNull();
  });

  it("returns the course with its modules and lessons in position order", () => {
    editor.createModule({ courseId: course.id, title: "Second", position: 2 });
    const first = editor.createModule({
      courseId: course.id,
      title: "First",
      position: 1,
    });
    editor.createLesson({
      moduleId: first.id,
      title: "B",
      content: null,
      videoUrl: null,
      position: 2,
      durationMinutes: null,
    });
    editor.createLesson({
      moduleId: first.id,
      title: "A",
      content: null,
      videoUrl: null,
      position: 1,
      durationMinutes: null,
    });

    const result = editor.getCourseWithDetails(course.id);

    expect(result?.title).toBe("Test Course");
    expect(result?.modules.map((m) => m.title)).toEqual(["First", "Second"]);
    expect(result?.modules[0].lessons.map((lesson) => lesson.title)).toEqual([
      "A",
      "B",
    ]);
  });
});

describe("course stats", () => {
  it("counts lessons across the course's modules", () => {
    const mod = editor.createModule({
      courseId: course.id,
      title: "One",
      position: null,
    });
    editor.createLesson({
      moduleId: mod.id,
      title: "A",
      content: null,
      videoUrl: null,
      position: null,
      durationMinutes: null,
    });
    editor.createLesson({
      moduleId: mod.id,
      title: "B",
      content: null,
      videoUrl: null,
      position: null,
      durationMinutes: null,
    });

    expect(editor.getLessonCountForCourse(course.id)).toBe(2);
    expect(editor.getLessonCountForCourse(9999)).toBe(0);
  });

  it("counts enrollments on the course", () => {
    const otherCourse = db
      .insert(schema.courses)
      .values({
        title: "Other",
        slug: "other",
        description: "Other",
        salesCopy: markdown("Other"),
        instructorId: base.instructor.id,
        categoryId: base.category.id,
        status: CourseStatus.Published,
      })
      .returning()
      .get();
    enroll(base.user.id, course.id);
    enroll(base.instructor.id, course.id);
    enroll(base.user.id, otherCourse.id);

    expect(editor.getEnrollmentCountForCourse(course.id)).toBe(2);
  });
});

describe("course updates", () => {
  it("updates title and description together", () => {
    editor.updateCourse(course.id, {
      title: "New Title",
      description: "New description",
    });
    expect(editor.getCourseWithDetails(course.id)).toMatchObject({
      title: "New Title",
      description: "New description",
    });
  });

  it("updates status, price and the PPP flag", () => {
    expect(editor.getCourseWithDetails(course.id)?.pppEnabled).toBe(true);
    editor.updateCourseStatus(course.id, CourseStatus.Archived);
    editor.updateCoursePrice(course.id, 4999);
    editor.updateCoursePppEnabled(course.id, false);
    expect(editor.getCourseWithDetails(course.id)).toMatchObject({
      status: CourseStatus.Archived,
      price: 4999,
      pppEnabled: false,
    });
  });

  it("stores sales copy and refuses an empty one", () => {
    editor.updateCourseSalesCopy(course.id, "**Bold** pitch");
    expect(editor.getCourseWithDetails(course.id)?.salesCopy).toBe(
      "**Bold** pitch"
    );
    expect(() => editor.updateCourseSalesCopy(course.id, "   ")).toThrowError(
      "Sales copy cannot be empty"
    );
  });
});

describe("curriculum", () => {
  it("creates modules at the next position when none is given", () => {
    const first = editor.createModule({
      courseId: course.id,
      title: "One",
      position: null,
    });
    const second = editor.createModule({
      courseId: course.id,
      title: "Two",
      position: null,
    });
    expect([first.position, second.position]).toEqual([1, 2]);
  });

  it("renames and deletes modules, taking their lessons with them", () => {
    const mod = editor.createModule({
      courseId: course.id,
      title: "Old",
      position: null,
    });
    const lesson = editor.createLesson({
      moduleId: mod.id,
      title: "L",
      content: null,
      videoUrl: null,
      position: null,
      durationMinutes: null,
    });
    editor.updateModuleTitle(mod.id, "New");
    expect(editor.getModuleById(mod.id)?.title).toBe("New");

    editor.deleteModule(mod.id);
    expect(editor.getModuleById(mod.id)).toBeUndefined();
    expect(editor.getLessonById(lesson.id)).toBeUndefined();
  });

  it("reorders lessons inside their module", () => {
    const mod = editor.createModule({
      courseId: course.id,
      title: "Mod",
      position: null,
    });
    const a = editor.createLesson({
      moduleId: mod.id,
      title: "A",
      content: null,
      videoUrl: null,
      position: null,
      durationMinutes: null,
    });
    const b = editor.createLesson({
      moduleId: mod.id,
      title: "B",
      content: null,
      videoUrl: null,
      position: null,
      durationMinutes: null,
    });
    const reordered = editor.reorderLessons(mod.id, [b.id, a.id]);
    expect(reordered.map((l) => l.title)).toEqual(["B", "A"]);
    expect(reordered.map((l) => l.position)).toEqual([1, 2]);
    expect(
      editor
        .getCourseWithDetails(course.id)
        ?.modules[0].lessons.map((l) => l.title)
    ).toEqual(["B", "A"]);
  });

  it("reorders modules and returns them in the new order", () => {
    const a = editor.createModule({
      courseId: course.id,
      title: "A",
      position: null,
    });
    const b = editor.createModule({
      courseId: course.id,
      title: "B",
      position: null,
    });

    const reordered = editor.reorderModules(course.id, [b.id, a.id]);

    expect(reordered.map((mod) => mod.title)).toEqual(["B", "A"]);
    expect(reordered.map((mod) => mod.position)).toEqual([1, 2]);
  });

  it("renames and deletes lessons, keeping markdown content intact", () => {
    const mod = editor.createModule({
      courseId: course.id,
      title: "Mod",
      position: null,
    });
    const lesson = editor.createLesson({
      moduleId: mod.id,
      title: "L",
      content: "Some **content**",
      videoUrl: null,
      position: null,
      durationMinutes: null,
    });
    expect(editor.getLessonById(lesson.id)).toMatchObject({
      title: "L",
      content: "Some **content**",
    });

    editor.updateLessonTitle(lesson.id, "Renamed");
    expect(editor.getLessonById(lesson.id)?.title).toBe("Renamed");

    editor.deleteLesson(lesson.id);
    expect(editor.getLessonById(lesson.id)).toBeUndefined();
  });

  it("moves a lesson into a gap in another module", () => {
    const source = editor.createModule({
      courseId: course.id,
      title: "Source",
      position: null,
    });
    const target = editor.createModule({
      courseId: course.id,
      title: "Target",
      position: null,
    });
    const a = editor.createLesson({
      moduleId: source.id,
      title: "A",
      content: null,
      videoUrl: null,
      position: null,
      durationMinutes: null,
    });
    const b = editor.createLesson({
      moduleId: source.id,
      title: "B",
      content: null,
      videoUrl: null,
      position: null,
      durationMinutes: null,
    });
    const c = editor.createLesson({
      moduleId: target.id,
      title: "C",
      content: null,
      videoUrl: null,
      position: null,
      durationMinutes: null,
    });

    editor.moveLessonToModule({
      lessonId: a.id,
      targetModuleId: target.id,
      targetPosition: 1,
    });

    const result = editor.getCourseWithDetails(course.id);
    expect(result?.modules[0].lessons.map((lesson) => lesson.id)).toEqual([
      b.id,
    ]);
    expect(result?.modules[1].lessons.map((lesson) => lesson.id)).toEqual([
      a.id,
      c.id,
    ]);
    expect(
      editor.moveLessonToModule({
        lessonId: 9999,
        targetModuleId: target.id,
        targetPosition: 1,
      })
    ).toBeNull();
  });
});

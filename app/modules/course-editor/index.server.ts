import { db } from "~/db";
import type { CourseStatus } from "~/db/schema";
import {
  getCourseWithDetails,
  getEnrollmentCountForCourse,
  getLessonCountForCourse,
  updateCourse,
  updateCoursePrice,
  updateCoursePppEnabled,
  updateCourseSalesCopy,
  updateCourseStatus,
  type Db,
} from "./lib/course";
import {
  createLesson,
  createModule,
  deleteLesson,
  deleteModule,
  getLessonById,
  getModuleById,
  moveLessonToModule,
  reorderLessons,
  reorderModules,
  updateLessonTitle,
  updateModuleTitle,
} from "./lib/curriculum";

export type { CourseWithDetails } from "./lib/course";

function courseDetails(database: Db) {
  return {
    getCourseWithDetails(id: number) {
      return getCourseWithDetails(database, id);
    },
    getLessonCountForCourse(courseId: number) {
      return getLessonCountForCourse(database, courseId);
    },
    getEnrollmentCountForCourse(courseId: number) {
      return getEnrollmentCountForCourse(database, courseId);
    },
    updateCourse(id: number, fields: { title: string; description: string }) {
      return updateCourse(database, id, fields);
    },
    updateCourseStatus(id: number, status: CourseStatus) {
      return updateCourseStatus(database, id, status);
    },
    updateCourseSalesCopy(id: number, salesCopy: string) {
      return updateCourseSalesCopy(database, id, salesCopy);
    },
    updateCoursePrice(id: number, price: number) {
      return updateCoursePrice(database, id, price);
    },
    updateCoursePppEnabled(id: number, pppEnabled: boolean) {
      return updateCoursePppEnabled(database, id, pppEnabled);
    },
  };
}

function moduleEdits(database: Db) {
  return {
    getModuleById(id: number) {
      return getModuleById(database, id);
    },
    createModule(input: {
      courseId: number;
      title: string;
      position: number | null;
    }) {
      return createModule(database, input);
    },
    updateModuleTitle(id: number, title: string) {
      return updateModuleTitle(database, id, title);
    },
    deleteModule(id: number) {
      return deleteModule(database, id);
    },
    reorderModules(courseId: number, moduleIds: number[]) {
      return reorderModules(database, courseId, moduleIds);
    },
  };
}

function lessonEdits(database: Db) {
  return {
    getLessonById(id: number) {
      return getLessonById(database, id);
    },
    createLesson(input: {
      moduleId: number;
      title: string;
      content: string | null;
      videoUrl: string | null;
      position: number | null;
      durationMinutes: number | null;
    }) {
      return createLesson(database, input);
    },
    updateLessonTitle(id: number, title: string) {
      return updateLessonTitle(database, id, title);
    },
    deleteLesson(id: number) {
      return deleteLesson(database, id);
    },
    reorderLessons(moduleId: number, lessonIds: number[]) {
      return reorderLessons(database, moduleId, lessonIds);
    },
    moveLessonToModule(input: {
      lessonId: number;
      targetModuleId: number;
      targetPosition: number;
    }) {
      return moveLessonToModule(database, input);
    },
  };
}

/**
 * The instructor's course editor bound to a database. The app uses
 * `courseEditor`, which reads the app database; tests build their own against
 * a test database.
 */
export function createCourseEditor(database: Db) {
  return {
    ...courseDetails(database),
    ...moduleEdits(database),
    ...lessonEdits(database),
  };
}

// Pure so a route importing this only for its loader doesn't pull the
// database into the client bundle (see `~/db`).
export const courseEditor = /* @__PURE__ */ createCourseEditor(db);

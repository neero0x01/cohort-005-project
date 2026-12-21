import {
  describeCourseCard as describeCard,
  type CourseCardDescription,
} from "./lib/card";

export type { CourseCardBadge, CourseCardDescription } from "./lib/card";

/** Pure — safe to call in the render path. */
export function describeCourseCard(input: {
  viewerId: number | null;
  instructorId: number;
  enrolled: boolean;
}): CourseCardDescription {
  return describeCard(input);
}

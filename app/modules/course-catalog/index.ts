import {
  describeCourseCard as describeCard,
  type CourseCardDescription,
} from "./lib/card";

export type { CourseCardBadge, CourseCardDescription } from "./lib/card";

/**
 * What a card on the course catalog tells the viewer about their
 * relationship to a course: the badge beside the category and whether the
 * footer still shows a price. Pure — safe to call in the render path.
 */
export function describeCourseCard(input: {
  viewerId: number | null;
  instructorId: number;
  enrolled: boolean;
}): CourseCardDescription {
  return describeCard(input);
}

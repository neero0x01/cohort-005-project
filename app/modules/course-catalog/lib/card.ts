export type CourseCardBadge = "your-course" | "enrolled";

export type CourseCardDescription = {
  /** The badge beside the category, or null when the card shows none. */
  badge: CourseCardBadge | null;
  /**
   * Whether the footer still shows a price. A price is a buying signal: on a
   * course the viewer already owns it argues the opposite, so it comes off.
   */
  showPrice: boolean;
};

/**
 * What a catalog card tells the viewer about their relationship to a course.
 * The course's own Instructor gets "Your Course" and keeps the listed price —
 * it is still theirs to sell. An Enrollment gets "Enrolled", and the price
 * comes off because there is nothing left to buy. Everyone else, including
 * anyone signed out, sees the price and no badge.
 */
export function describeCourseCard(input: {
  viewerId: number | null;
  instructorId: number;
  enrolled: boolean;
}): CourseCardDescription {
  if (input.viewerId === null) return { badge: null, showPrice: true };
  if (input.viewerId === input.instructorId) {
    return { badge: "your-course", showPrice: true };
  }
  if (input.enrolled) return { badge: "enrolled", showPrice: false };
  return { badge: null, showPrice: true };
}

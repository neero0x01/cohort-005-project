import { describe, it, expect } from "vitest";
import { describeCourseCard } from "../index";

describe("describeCourseCard", () => {
  it("shows no badge and the price to a signed-out visitor", () => {
    expect(
      describeCourseCard({ viewerId: null, instructorId: 1, enrolled: false })
    ).toEqual({ badge: null, showPrice: true });
  });

  it("shows no badge and the price to a Person with no relationship to the course", () => {
    expect(
      describeCourseCard({ viewerId: 2, instructorId: 1, enrolled: false })
    ).toEqual({ badge: null, showPrice: true });
  });

  it("says Enrolled and drops the price on a course the viewer owns", () => {
    expect(
      describeCourseCard({ viewerId: 2, instructorId: 1, enrolled: true })
    ).toEqual({ badge: "enrolled", showPrice: false });
  });

  it("says Your Course to the Instructor, who keeps the listed price", () => {
    expect(
      describeCourseCard({ viewerId: 1, instructorId: 1, enrolled: false })
    ).toEqual({ badge: "your-course", showPrice: true });
  });

  it("prefers Your Course when the Instructor is also enrolled", () => {
    expect(
      describeCourseCard({ viewerId: 1, instructorId: 1, enrolled: true })
    ).toEqual({ badge: "your-course", showPrice: true });
  });

  it("ignores an enrolled flag that arrives without a signed-in viewer", () => {
    expect(
      describeCourseCard({ viewerId: null, instructorId: 1, enrolled: true })
    ).toEqual({ badge: null, showPrice: true });
  });
});

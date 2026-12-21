import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { UserRole } from "~/db/schema";
import { Sidebar } from "~/components/sidebar";

function renderSidebar() {
  const router = createMemoryRouter([
    {
      path: "*",
      element: (
        <Sidebar
          currentUser={{
            id: 1,
            name: "Emma Wilson",
            role: UserRole.Student,
            avatarUrl: null,
          }}
          recentCourses={[
            {
              courseId: 1,
              title: "Building REST APIs with Node",
              slug: "rest-apis",
              coverImageUrl: null,
              completedLessons: 1,
              totalLessons: 4,
              progress: 25,
            },
          ]}
        />
      ),
    },
  ]);
  return renderToStaticMarkup(<RouterProvider router={router} />);
}

describe("Sidebar", () => {
  it("exposes the full user name as a tooltip on the truncated footer", () => {
    expect(renderSidebar()).toContain('title="Emma Wilson"');
  });

  it("exposes the full course title as a tooltip on truncated recent courses", () => {
    expect(renderSidebar()).toContain('title="Building REST APIs with Node"');
  });
});

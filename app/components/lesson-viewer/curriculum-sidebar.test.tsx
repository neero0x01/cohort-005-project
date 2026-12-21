import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryRouter, RouterProvider } from "react-router";
import { describe, expect, it } from "vitest";
import { CurriculumSidebar } from "~/components/lesson-viewer/curriculum-sidebar";

function renderCurriculumSidebar() {
  const router = createMemoryRouter([
    {
      path: "*",
      element: (
        <CurriculumSidebar
          course={{ id: 1, title: "Node Fundamentals", slug: "node" }}
          curriculum={[
            {
              id: 10,
              title: "Getting Started",
              lessons: [
                {
                  id: 100,
                  title: "Building a Robust Validation Layer for Forms",
                },
              ],
            },
          ]}
          currentLessonId={100}
          lessonProgressMap={{}}
          enrolled={false}
        />
      ),
    },
  ]);
  return renderToStaticMarkup(<RouterProvider router={router} />);
}

describe("CurriculumSidebar", () => {
  it("exposes the full lesson title as a tooltip on truncated links", () => {
    expect(renderCurriculumSidebar()).toContain(
      'title="Building a Robust Validation Layer for Forms"'
    );
  });
});

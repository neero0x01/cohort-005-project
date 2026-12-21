// @vitest-environment happy-dom

import { act, StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createMemoryRouter, RouterProvider } from "react-router";
import confetti from "canvas-confetti";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  justPurchasedPath,
  purchaseWelcomePath,
  usePurchaseCelebration,
} from "../index";

vi.mock("canvas-confetti", () => ({ default: vi.fn() }));

declare global {
  var IS_REACT_ACT_ENVIRONMENT: boolean | undefined;
}

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const fireConfetti = vi.mocked(confetti);

let container: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
let router: ReturnType<typeof createMemoryRouter>;
let mounted: boolean;

beforeEach(() => {
  fireConfetti.mockClear();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  mounted = false;
});

afterEach(() => {
  if (mounted) act(() => root.unmount());
  container.remove();
});

function CelebrationProbe() {
  usePurchaseCelebration();
  return null;
}

async function renderWelcome(url: string, strict = false) {
  router = createMemoryRouter(
    [{ path: "/courses/:slug/welcome", element: <CelebrationProbe /> }],
    { initialEntries: [url] }
  );
  mounted = true;
  const provider = <RouterProvider router={router} />;
  await act(async () =>
    root.render(strict ? <StrictMode>{provider}</StrictMode> : provider)
  );
  // fireConfetti awaits a dynamic import; let the microtasks land.
  await act(async () => {});
}

describe("purchaseWelcomePath", () => {
  it("is the course's welcome page carrying the just_purchased flag", () => {
    expect(purchaseWelcomePath("design-systems-with-tailwind")).toBe(
      "/courses/design-systems-with-tailwind/welcome?just_purchased=1"
    );
  });
});

describe("justPurchasedPath", () => {
  it("flags any post-purchase landing path", () => {
    expect(justPurchasedPath("/team")).toBe("/team?just_purchased=1");
  });
});

describe("usePurchaseCelebration", () => {
  it("fires one reduced-motion-aware burst on a fresh purchase", async () => {
    await renderWelcome("/courses/x/welcome?just_purchased=1");

    expect(fireConfetti).toHaveBeenCalledTimes(1);
    expect(fireConfetti).toHaveBeenCalledWith({
      particleCount: 120,
      spread: 80,
      origin: { y: 0.3 },
      disableForReducedMotion: true,
    });
  });

  it("strips the flag with a replace navigation", async () => {
    await renderWelcome("/courses/x/welcome?just_purchased=1&other=keep");

    expect(router.state.location.search).toBe("?other=keep");
    expect(router.state.historyAction).toBe("REPLACE");
  });

  it("stays quiet on a plain welcome visit", async () => {
    await renderWelcome("/courses/x/welcome");

    expect(fireConfetti).not.toHaveBeenCalled();
    expect(router.state.historyAction).toBe("POP");
  });

  it("stays quiet when the flag is not 1", async () => {
    await renderWelcome("/courses/x/welcome?just_purchased=yes");

    expect(fireConfetti).not.toHaveBeenCalled();
    expect(router.state.location.search).toBe("?just_purchased=yes");
  });

  it("fires once when StrictMode replays the mount effect", async () => {
    await renderWelcome("/courses/x/welcome?just_purchased=1", true);

    expect(fireConfetti).toHaveBeenCalledTimes(1);
  });

  it("fires when the flag arrives after mount", async () => {
    await renderWelcome("/courses/x/welcome");

    await act(async () => {
      await router.navigate("/courses/x/welcome?just_purchased=1");
    });
    await act(async () => {});

    expect(fireConfetti).toHaveBeenCalledTimes(1);
    expect(router.state.location.search).toBe("");
  });
});

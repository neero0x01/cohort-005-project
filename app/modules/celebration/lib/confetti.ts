export async function fireConfetti(): Promise<void> {
  // Imported on demand: the library and its canvas only exist in the browser,
  // and only a fresh purchase ever pays the bundle cost.
  const { default: confetti } = await import("canvas-confetti");
  confetti({
    particleCount: 120,
    spread: 80,
    origin: { y: 0.3 },
    disableForReducedMotion: true,
  });
}

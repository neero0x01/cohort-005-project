// Seat claimers land on the same welcome page without this flag, so the flag
// is what ties one burst of confetti to one purchase.
const JUST_PURCHASED = "just_purchased";

export function justPurchasedPath(path: string): string {
  return `${path}?${JUST_PURCHASED}=1`;
}

export function purchaseWelcomePath(slug: string): string {
  return justPurchasedPath(`/courses/${slug}/welcome`);
}

export function isJustPurchased(searchParams: URLSearchParams): boolean {
  return searchParams.get(JUST_PURCHASED) === "1";
}

export function clearJustPurchased(searchParams: URLSearchParams): void {
  searchParams.delete(JUST_PURCHASED);
}

import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { fireConfetti } from "./confetti";
import { clearJustPurchased, isJustPurchased } from "./just-purchased";

export function usePurchaseCelebration(): void {
  const [searchParams, setSearchParams] = useSearchParams();
  // StrictMode replays mount effects in dev; the ref keeps the burst to one
  // firing before the flag is stripped.
  const celebrated = useRef(false);

  useEffect(() => {
    if (celebrated.current || !isJustPurchased(searchParams)) return;
    celebrated.current = true;
    void fireConfetti();
    setSearchParams(
      (prev) => {
        clearJustPurchased(prev);
        return prev;
      },
      { replace: true }
    );
  }, [searchParams, setSearchParams]);
}

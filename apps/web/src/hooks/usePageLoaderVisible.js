import { useEffect, useState, useSyncExternalStore } from "react";
import { spinnerStore } from "../stores/spinnerStore";

export const usePageLoaderVisible = () => {
  const isLoading = useSyncExternalStore(
    spinnerStore.subscribe,
    spinnerStore.getSnapshot,
    spinnerStore.getSnapshot,
  );
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (isLoading) {
      setIsVisible(true);
      return undefined;
    }

    const timer = setTimeout(() => setIsVisible(false), 200);
    return () => clearTimeout(timer);
  }, [isLoading]);

  return isVisible;
};

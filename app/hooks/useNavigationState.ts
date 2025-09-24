import { useNavigation, useLocation } from "react-router";
import { useState, useEffect } from "react";

export function useNavigationState() {
  const navigation = useNavigation();
  const location = useLocation();
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    if (navigation.state === "loading") {
      setIsNavigating(true);
    } else {
      // Add a small delay to prevent flickering
      const timer = setTimeout(() => {
        setIsNavigating(false);
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [navigation.state]);

  return {
    isNavigating,
    isSubmitting: navigation.state === "submitting",
    isSearching: navigation.state === "loading" && navigation.formMethod === "GET",
  };
}

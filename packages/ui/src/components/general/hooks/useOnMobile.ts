import { useMantineTheme } from "@mantine/core";
import { useMediaQueryValue } from "#@/components/general/hooks/useMediaQueryValue";

/**
 * Checks if the user is on a mobile device, using media queries.
 * WARNING: On by default (for SSR).
 */
export function useOnMobile() {
  const theme = useMantineTheme();
  return useMediaQueryValue(`(max-width: ${theme.breakpoints.sm})`, true);
}

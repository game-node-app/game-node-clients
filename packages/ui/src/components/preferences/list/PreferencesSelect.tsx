import { NativeSelect } from "@mantine/core";
import { usePreferencesList } from "./CardRowContext";
import type { PreferencesSelectProps } from "./CardRowContext";

/** Select shown on the trailing edge of a row; the app can swap the control through context. */
const PreferencesSelect = (props: PreferencesSelectProps) => {
  const { Select } = usePreferencesList();
  if (Select) return <>{Select(props)}</>;

  return (
    <NativeSelect
      aria-label={props.ariaLabel}
      value={props.value}
      data={props.options}
      onChange={(evt) => props.onChange(evt.currentTarget.value)}
      className="max-w-[55%] shrink-0"
    />
  );
};

export { PreferencesSelect };

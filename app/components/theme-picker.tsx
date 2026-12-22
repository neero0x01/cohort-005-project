import { Monitor, Moon, Sun } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useDarkMode, type ThemePreference } from "~/modules/theme";

const themeOptions = [
  { value: "system", label: "System", Icon: Monitor },
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
] as const;

export function ThemePicker({ className }: { className?: string }) {
  const { preference, setThemePreference } = useDarkMode();
  return (
    <Select
      value={preference}
      onValueChange={(value) => setThemePreference(value as ThemePreference)}
    >
      <SelectTrigger size="sm" aria-label="Theme" className={className}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {themeOptions.map(({ value, label, Icon }) => (
          <SelectItem key={value} value={value}>
            <Icon className="size-4" />
            {label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

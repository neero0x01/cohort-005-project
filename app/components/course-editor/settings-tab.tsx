import { useId } from "react";
import { Link, useFetcher } from "react-router";
import { Eye, Globe } from "lucide-react";
import { CourseStatus } from "~/db/schema";
import { Card, CardContent, CardHeader } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Switch } from "~/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { useActionToast } from "./hooks";

type SettingsCourse = {
  slug: string;
  status: CourseStatus;
  price: number;
  pppEnabled: boolean;
};

export function SettingsTab({ course }: { course: SettingsCourse }) {
  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold">Course Settings</h2>
      </CardHeader>
      <CardContent>
        <div className="divide-y divide-border">
          <StatusRow status={course.status} />
          <PriceRow price={course.price} />
          <PppRow pppEnabled={course.pppEnabled} />
          <LinksRow slug={course.slug} />
        </div>
      </CardContent>
    </Card>
  );
}

function SettingsRow({
  label,
  hint,
  labelId,
  children,
}: {
  label: string;
  hint?: string;
  labelId?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 py-4 first:pt-0 last:pb-0">
      <div>
        <p id={labelId} className="text-sm font-medium">
          {label}
        </p>
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

function StatusRow({ status }: { status: CourseStatus }) {
  const fetcher = useFetcher();
  const labelId = useId();
  useActionToast(fetcher, "Course status updated.");

  return (
    <SettingsRow
      label="Status"
      hint="Draft courses stay out of the catalog."
      labelId={labelId}
    >
      <Select
        value={status}
        onValueChange={(newStatus) =>
          fetcher.submit(
            { intent: "update-status", status: newStatus },
            { method: "post" }
          )
        }
      >
        <SelectTrigger className="w-36" aria-labelledby={labelId}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={CourseStatus.Draft}>Draft</SelectItem>
          <SelectItem value={CourseStatus.Published}>Published</SelectItem>
          <SelectItem value={CourseStatus.Archived}>Archived</SelectItem>
        </SelectContent>
      </Select>
    </SettingsRow>
  );
}

function PriceRow({ price }: { price: number }) {
  const fetcher = useFetcher();
  useActionToast(fetcher, "Price updated.");

  return (
    <SettingsRow label="Price">
      <div className="flex items-center gap-1">
        <span className="text-sm text-muted-foreground">$</span>
        <Input
          type="number"
          min="0"
          max="9999.99"
          step="0.01"
          defaultValue={(price / 100).toFixed(2)}
          className="w-28"
          onBlur={(event) => {
            const value = parseFloat(event.target.value);
            if (
              !isNaN(value) &&
              value >= 0 &&
              Math.round(value * 100) !== price
            ) {
              fetcher.submit(
                { intent: "update-price", price: event.target.value },
                { method: "post" }
              );
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              (event.target as HTMLInputElement).blur();
            }
          }}
        />
      </div>
    </SettingsRow>
  );
}

function PppRow({ pppEnabled }: { pppEnabled: boolean }) {
  const fetcher = useFetcher();
  const labelId = useId();
  useActionToast(fetcher, "PPP setting updated.");

  return (
    <SettingsRow
      label="Purchasing Power Parity"
      hint="Location-based discounts for students in lower-income countries."
      labelId={labelId}
    >
      <div className="flex items-center gap-2">
        <Globe className="size-4 text-muted-foreground" />
        <Switch
          checked={pppEnabled}
          onCheckedChange={(checked) =>
            fetcher.submit(
              { intent: "update-ppp-enabled", pppEnabled: String(checked) },
              { method: "post" }
            )
          }
          aria-labelledby={labelId}
        />
        <span className="text-xs text-muted-foreground">
          {pppEnabled ? "On" : "Off"}
        </span>
      </div>
    </SettingsRow>
  );
}

function LinksRow({ slug }: { slug: string }) {
  return (
    <SettingsRow label="Public page">
      <Link to={`/courses/${slug}`}>
        <Button variant="outline" size="sm">
          <Eye className="mr-1.5 size-4" />
          View Public Page
        </Button>
      </Link>
    </SettingsRow>
  );
}

import { useSearchParams } from "react-router";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Award,
  Search,
  Users,
} from "lucide-react";
import {
  applyRosterView,
  DEFAULT_ROSTER_VIEW,
  parseRosterView,
  rosterStatus,
  ROSTER_STATUS_LABELS,
  ROSTER_STATUSES,
  sortRosterBy,
  toRosterSearchParams,
  type RosterSortKey,
  type RosterStatus,
  type RosterStatusFilter,
  type RosterStudent,
  type RosterView,
} from "~/modules/roster";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";

const STATUS_BADGE_STYLES: Record<RosterStatus, string> = {
  completed:
    "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
  "in-progress":
    "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
  "not-started":
    "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400",
  lapsed:
    "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400",
};

export function StudentRoster({
  students,
  quizCount,
}: {
  students: RosterStudent[];
  quizCount: number;
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const view = parseRosterView(searchParams);
  const visibleStudents = applyRosterView(students, view);

  function updateView(next: RosterView, options?: { replace?: boolean }) {
    setSearchParams(toRosterSearchParams(next), {
      replace: options?.replace,
      preventScrollReset: true,
    });
  }

  return (
    <>
      <RosterSummary studentCount={students.length} quizCount={quizCount} />
      {students.length === 0 ? (
        <EmptyState
          icon={Users}
          message="No students enrolled in this course yet."
        />
      ) : (
        <>
          <RosterToolbar
            view={view}
            shown={visibleStudents.length}
            total={students.length}
            onChange={updateView}
          />
          {visibleStudents.length === 0 ? (
            <EmptyState
              icon={Search}
              message="No students match the current filters."
            />
          ) : (
            <RosterTable
              students={visibleStudents}
              quizCount={quizCount}
              view={view}
              onSort={updateView}
            />
          )}
        </>
      )}
    </>
  );
}

function EmptyState({
  icon: Icon,
  message,
}: {
  icon: typeof Users;
  message: string;
}) {
  return (
    <Card>
      <CardContent className="py-8 text-center">
        <Icon className="mx-auto mb-3 size-8 text-muted-foreground/50" />
        <p className="text-muted-foreground">{message}</p>
      </CardContent>
    </Card>
  );
}

function RosterSummary({
  studentCount,
  quizCount,
}: {
  studentCount: number;
  quizCount: number;
}) {
  return (
    <div className="mb-4 flex items-center gap-4 text-sm text-muted-foreground">
      <span className="flex items-center gap-1.5">
        <Users className="size-4" />
        {studentCount} {studentCount === 1 ? "student" : "students"} on the
        roster
      </span>
      {quizCount > 0 && (
        <span className="flex items-center gap-1.5">
          <Award className="size-4" />
          {quizCount} {quizCount === 1 ? "quiz" : "quizzes"}
        </span>
      )}
    </div>
  );
}

function RosterToolbar({
  view,
  shown,
  total,
  onChange,
}: {
  view: RosterView;
  shown: number;
  total: number;
  onChange: (next: RosterView, options?: { replace?: boolean }) => void;
}) {
  const isFiltering =
    view.query !== DEFAULT_ROSTER_VIEW.query ||
    view.status !== DEFAULT_ROSTER_VIEW.status;
  return (
    <div className="mb-4 flex flex-wrap items-center gap-3">
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={view.query}
          onChange={(event) =>
            onChange({ ...view, query: event.target.value }, { replace: true })
          }
          placeholder="Filter by name or email..."
          aria-label="Filter students"
          className="w-64 pl-8"
        />
      </div>
      <StatusFilter view={view} onChange={onChange} />
      {isFiltering && (
        <>
          <span className="text-sm text-muted-foreground">
            Showing {shown} of {total}
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange(DEFAULT_ROSTER_VIEW)}
          >
            Clear filters
          </Button>
        </>
      )}
    </div>
  );
}

function StatusFilter({
  view,
  onChange,
}: {
  view: RosterView;
  onChange: (next: RosterView) => void;
}) {
  return (
    <Select
      value={view.status}
      onValueChange={(status) =>
        onChange({ ...view, status: status as RosterStatusFilter })
      }
    >
      <SelectTrigger className="w-44" aria-label="Filter by status">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All statuses</SelectItem>
        {ROSTER_STATUSES.map((status) => (
          <SelectItem key={status} value={status}>
            {ROSTER_STATUS_LABELS[status]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function RosterTable({
  students,
  quizCount,
  view,
  onSort,
}: {
  students: RosterStudent[];
  quizCount: number;
  view: RosterView;
  onSort: (next: RosterView) => void;
}) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <RosterTableHead
              quizCount={quizCount}
              view={view}
              onSort={onSort}
            />
            <tbody>
              {students.map((student) => (
                <StudentRow
                  key={student.userId}
                  student={student}
                  showQuizScores={quizCount > 0}
                />
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}

function RosterTableHead({
  quizCount,
  view,
  onSort,
}: {
  quizCount: number;
  view: RosterView;
  onSort: (next: RosterView) => void;
}) {
  const plainTh =
    "px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground";
  return (
    <thead>
      <tr className="border-b border-border bg-muted/50">
        <SortableHeader sortKey="name" view={view} onSort={onSort}>
          Student
        </SortableHeader>
        <SortableHeader sortKey="enrolled" view={view} onSort={onSort}>
          Enrolled
        </SortableHeader>
        <SortableHeader sortKey="progress" view={view} onSort={onSort}>
          Progress
        </SortableHeader>
        <th className={plainTh}>Status</th>
        {quizCount > 0 && <th className={plainTh}>Quiz Scores</th>}
      </tr>
    </thead>
  );
}

function StudentRow({
  student,
  showQuizScores,
}: {
  student: RosterStudent;
  showQuizScores: boolean;
}) {
  const enrolledDate = new Date(student.enrolledAt).toLocaleDateString(
    "en-US",
    { year: "numeric", month: "short", day: "numeric" }
  );
  return (
    <tr className="border-b border-border last:border-0">
      <td className="px-4 py-3">
        <div>
          <p className="text-sm font-medium">{student.name}</p>
          <p className="text-xs text-muted-foreground">{student.email}</p>
        </div>
      </td>
      <td className="px-4 py-3 text-sm text-muted-foreground">
        {enrolledDate}
      </td>
      <td className="px-4 py-3">
        <ProgressMeter progress={student.progress} />
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={rosterStatus(student)} />
      </td>
      {showQuizScores && (
        <td className="px-4 py-3">
          <div className="flex flex-wrap gap-2">
            {student.quizScores.map((score) => (
              <QuizScoreChip key={score.quizId} score={score} />
            ))}
          </div>
        </td>
      )}
    </tr>
  );
}

function ProgressMeter({ progress }: { progress: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-24 rounded-full bg-muted">
        <div
          className="h-2 rounded-full bg-primary transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
      <span className="text-sm font-medium">{progress}%</span>
    </div>
  );
}

function StatusBadge({ status }: { status: RosterStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_BADGE_STYLES[status]}`}
    >
      {ROSTER_STATUS_LABELS[status]}
    </span>
  );
}

function QuizScoreChip({
  score,
}: {
  score: RosterStudent["quizScores"][number];
}) {
  const styles = score.passed
    ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400"
    : "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400";
  return (
    <div
      className="flex items-center gap-1"
      title={`${score.quizTitle} (${score.lessonTitle})`}
    >
      {score.bestScore === null ? (
        <span className="text-xs text-muted-foreground">—</span>
      ) : (
        <span
          className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${styles}`}
        >
          {Math.round(score.bestScore * 100)}%
        </span>
      )}
    </div>
  );
}

function SortableHeader({
  sortKey,
  view,
  onSort,
  children,
}: {
  sortKey: RosterSortKey;
  view: RosterView;
  onSort: (next: RosterView) => void;
  children: React.ReactNode;
}) {
  const active = view.sort === sortKey;
  return (
    <th
      className="px-4 py-3 text-left"
      aria-sort={
        active
          ? view.direction === "asc"
            ? "ascending"
            : "descending"
          : undefined
      }
    >
      <button
        type="button"
        onClick={() => onSort(sortRosterBy(view, sortKey))}
        className="inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-muted-foreground hover:text-foreground"
      >
        {children}
        {active ? (
          view.direction === "asc" ? (
            <ArrowUp className="size-3.5" />
          ) : (
            <ArrowDown className="size-3.5" />
          )
        ) : (
          <ArrowUpDown className="size-3.5 opacity-50" />
        )}
      </button>
    </th>
  );
}

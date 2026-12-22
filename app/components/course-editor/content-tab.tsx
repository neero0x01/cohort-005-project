import { Link, useFetcher } from "react-router";
import {
  DragDropContext,
  Draggable,
  Droppable,
  type DraggableProvided,
  type DraggableStateSnapshot,
  type DroppableProvided,
  type DropResult,
} from "@hello-pangea/dnd";
import { BookOpen, Clock, Eye, FileEdit, GripVertical } from "lucide-react";
import { Card, CardContent, CardHeader } from "~/components/ui/card";
import { Button } from "~/components/ui/button";
import { formatDuration } from "~/lib/utils";
import type { CourseWithDetails } from "~/modules/course-editor";
import {
  InlineEditableLessonTitle,
  InlineEditableModuleTitle,
} from "./inline-editable";
import {
  AddLessonForm,
  AddModuleForm,
  DeleteLessonButton,
  DeleteModuleButton,
} from "./module-forms";
import { useActionToast, type Fetcher } from "./hooks";

type CourseModule = CourseWithDetails["modules"][number];
type CourseLesson = CourseModule["lessons"][number];

type DragTarget = {
  source: DropResult["source"];
  destination: NonNullable<DropResult["destination"]>;
};

function submitModuleReorder(
  fetcher: Fetcher,
  courseModules: CourseModule[],
  drag: DragTarget
) {
  const reordered = Array.from(courseModules);
  const [moved] = reordered.splice(drag.source.index, 1);
  reordered.splice(drag.destination.index, 0, moved);
  fetcher.submit(
    {
      intent: "reorder-modules",
      moduleIds: JSON.stringify(reordered.map((mod) => mod.id)),
    },
    { method: "post" }
  );
}

function submitLessonReorder(
  fetcher: Fetcher,
  sourceModule: CourseModule,
  drag: DragTarget
) {
  const reordered = Array.from(sourceModule.lessons);
  const [moved] = reordered.splice(drag.source.index, 1);
  reordered.splice(drag.destination.index, 0, moved);
  fetcher.submit(
    {
      intent: "reorder-lessons",
      moduleId: String(sourceModule.id),
      lessonIds: JSON.stringify(reordered.map((lesson) => lesson.id)),
    },
    { method: "post" }
  );
}

function submitLessonMove(
  fetcher: Fetcher,
  course: CourseWithDetails,
  drag: DragTarget
) {
  const sourceModuleId = parseInt(
    drag.source.droppableId.replace("lessons-", ""),
    10
  );
  const destModuleId = parseInt(
    drag.destination.droppableId.replace("lessons-", ""),
    10
  );
  const sourceModule = course.modules.find((mod) => mod.id === sourceModuleId);
  const lesson = sourceModule?.lessons[drag.source.index];
  if (!sourceModule || !lesson) return;

  if (sourceModuleId === destModuleId) {
    submitLessonReorder(fetcher, sourceModule, drag);
    return;
  }

  // Target position is 1-based (destination index + 1)
  fetcher.submit(
    {
      intent: "move-lesson",
      lessonId: String(lesson.id),
      targetModuleId: String(destModuleId),
      targetPosition: String(drag.destination.index + 1),
    },
    { method: "post" }
  );
}

export function ContentTab({ course }: { course: CourseWithDetails }) {
  const reorderFetcher = useFetcher();
  const lessonReorderFetcher = useFetcher();
  useActionToast(reorderFetcher, "Modules reordered.");
  useActionToast(lessonReorderFetcher, "Lessons reordered.");

  function handleDragEnd(result: DropResult) {
    if (!result.destination) return;
    if (
      result.source.droppableId === result.destination.droppableId &&
      result.source.index === result.destination.index
    ) {
      return;
    }
    const drag = { source: result.source, destination: result.destination };
    if (result.type === "module") {
      submitModuleReorder(reorderFetcher, course.modules, drag);
    } else if (result.type === "lesson") {
      submitLessonMove(lessonReorderFetcher, course, drag);
    }
  }

  return (
    <>
      {course.modules.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center">
            <BookOpen className="mx-auto mb-3 size-8 text-muted-foreground/50" />
            <p className="text-muted-foreground">
              No modules yet. Add your first module to start building content.
            </p>
          </CardContent>
        </Card>
      ) : (
        <ModuleDragList course={course} onDragEnd={handleDragEnd} />
      )}
      <AddModuleForm />
    </>
  );
}

function ModuleDragList({
  course,
  onDragEnd,
}: {
  course: CourseWithDetails;
  onDragEnd: (result: DropResult) => void;
}) {
  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <Droppable droppableId="modules" type="module">
        {(provided) => (
          <div
            className="space-y-4"
            ref={provided.innerRef}
            {...provided.droppableProps}
          >
            {course.modules.map((mod, index) => (
              <Draggable
                key={mod.id}
                draggableId={String(mod.id)}
                index={index}
              >
                {(dragProvided, snapshot) => (
                  <ModuleCard
                    course={course}
                    mod={mod}
                    provided={dragProvided}
                    snapshot={snapshot}
                  />
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}

function ModuleCard({
  course,
  mod,
  provided,
  snapshot,
}: {
  course: CourseWithDetails;
  mod: CourseModule;
  provided: DraggableProvided;
  snapshot: DraggableStateSnapshot;
}) {
  return (
    <div ref={provided.innerRef} {...provided.draggableProps}>
      <Card
        className={
          snapshot.isDragging ? "shadow-lg ring-2 ring-primary/50" : ""
        }
      >
        <CardHeader>
          <ModuleCardHeader mod={mod} provided={provided} />
        </CardHeader>
        <CardContent>
          {mod.lessons.length === 0 ? (
            <p className="px-3 py-2 text-sm text-muted-foreground">
              No lessons yet.
            </p>
          ) : (
            <Droppable droppableId={`lessons-${mod.id}`} type="lesson">
              {(lessonDropProvided) => (
                <LessonList
                  course={course}
                  mod={mod}
                  provided={lessonDropProvided}
                />
              )}
            </Droppable>
          )}
          <AddLessonForm moduleId={mod.id} />
        </CardContent>
      </Card>
    </div>
  );
}

function ModuleCardHeader({
  mod,
  provided,
}: {
  mod: CourseModule;
  provided: DraggableProvided;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2 flex-1">
        <div
          {...provided.dragHandleProps}
          className="cursor-grab active:cursor-grabbing rounded p-1 text-muted-foreground hover:text-foreground hover:bg-muted"
        >
          <GripVertical className="size-5" />
        </div>
        <div className="flex-1">
          <InlineEditableModuleTitle value={mod.title} moduleId={mod.id} />
          <p className="mt-1 px-2 text-sm text-muted-foreground">
            {mod.lessons.length}{" "}
            {mod.lessons.length === 1 ? "lesson" : "lessons"}
          </p>
        </div>
      </div>
      <DeleteModuleButton moduleId={mod.id} moduleTitle={mod.title} />
    </div>
  );
}

function LessonList({
  course,
  mod,
  provided,
}: {
  course: CourseWithDetails;
  mod: CourseModule;
  provided: DroppableProvided;
}) {
  return (
    <ul
      className="space-y-1"
      ref={provided.innerRef}
      {...provided.droppableProps}
    >
      {mod.lessons.map((lesson, index) => (
        <Draggable
          key={lesson.id}
          draggableId={`lesson-${lesson.id}`}
          index={index}
        >
          {(dragProvided, snapshot) => (
            <LessonRow
              course={course}
              lesson={lesson}
              provided={dragProvided}
              snapshot={snapshot}
            />
          )}
        </Draggable>
      ))}
      {provided.placeholder}
    </ul>
  );
}

function LessonRow({
  course,
  lesson,
  provided,
  snapshot,
}: {
  course: CourseWithDetails;
  lesson: CourseLesson;
  provided: DraggableProvided;
  snapshot: DraggableStateSnapshot;
}) {
  return (
    <li ref={provided.innerRef} {...provided.draggableProps}>
      <div
        className={`flex items-center gap-2 rounded-md px-3 py-1.5 text-sm${
          snapshot.isDragging
            ? " bg-muted shadow-md ring-1 ring-primary/30"
            : ""
        }`}
      >
        <div
          {...provided.dragHandleProps}
          className="cursor-grab active:cursor-grabbing rounded p-0.5 text-muted-foreground hover:text-foreground hover:bg-muted"
        >
          <GripVertical className="size-4" />
        </div>
        <div className="flex-1">
          <InlineEditableLessonTitle
            value={lesson.title}
            lessonId={lesson.id}
          />
        </div>
        {lesson.durationMinutes && (
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3" />
            {formatDuration(lesson.durationMinutes, true, false, false)}
          </span>
        )}
        <LessonActions course={course} lesson={lesson} />
      </div>
    </li>
  );
}

function LessonActions({
  course,
  lesson,
}: {
  course: CourseWithDetails;
  lesson: CourseLesson;
}) {
  const linkClass = "h-6 w-6 p-0 text-muted-foreground hover:text-foreground";
  return (
    <>
      <Link
        to={`/courses/${course.slug}/lessons/${lesson.id}`}
        title="View lesson"
      >
        <Button variant="ghost" size="sm" className={linkClass}>
          <Eye className="size-3.5" />
        </Button>
      </Link>
      <Link
        to={`/instructor/${course.id}/lessons/${lesson.id}`}
        title="Edit lesson"
      >
        <Button variant="ghost" size="sm" className={linkClass}>
          <FileEdit className="size-3.5" />
        </Button>
      </Link>
      <DeleteLessonButton lessonId={lesson.id} lessonTitle={lesson.title} />
    </>
  );
}

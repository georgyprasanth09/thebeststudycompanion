import { useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Clock3, Pencil, Plus, Trash2 } from "lucide-react";
import { progressColor } from "@/lib/progress-color";
import { SubjectDialog } from "@/components/subjects/SubjectDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppStore } from "@/store/app-store";
import { Subject, TaskType } from "@/types/models";
import { formatDuration } from "@/utils/format";

function taskTypeLabel(task: { type?: string; category?: string }): string {
  if (task.type === TaskType.SHORT_TERM) return "Short-Term";
  if (task.type === TaskType.LONG_TERM) return "Long-Term";
  if (task.type === TaskType.DAILY) return "Daily";
  if (task.category === "shortTerm") return "Short-Term";
  if (task.category === "longTerm") return "Long-Term";
  if (task.category === "daily") return "Daily";
  return "Task";
}

export default function SubjectsPage() {
  const { data, addSubject, updateSubject, deleteSubject, tasksForSubject } = useAppStore();
  const reduceMotion = useReducedMotion();

  const containerVariants = {
    hidden: {},
    visible: { transition: { staggerChildren: reduceMotion ? 0 : 0.06 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reduceMotion ? 0 : 0.28,
        ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
      },
    },
  };

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);

  const totalsBySubject = useMemo(() => {
    if (!data) return new Map<string, number>();
    const map = new Map<string, number>();
    data.sessions.forEach((session) => {
      if (!session.subjectId) return;
      map.set(session.subjectId, (map.get(session.subjectId) ?? 0) + session.durationMs);
    });
    return map;
  }, [data]);

  const sortedSubjects = useMemo(
    () => (data ? [...data.subjects].sort((a, b) => a.name.localeCompare(b.name)) : []),
    [data],
  );

  const selectedSubject =
    sortedSubjects.find((s) => s.id === selectedSubjectId) ?? sortedSubjects[0] ?? null;

  const chronologicalTasks = useMemo(() => {
    if (!selectedSubject) return [];
    return [...tasksForSubject(selectedSubject.id)].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    );
  }, [selectedSubject, tasksForSubject]);

  if (!data) return null;

  const editingSubject = editingSubjectId
    ? sortedSubjects.find((s) => s.id === editingSubjectId)
    : undefined;

  const openCreate = () => {
    setEditingSubjectId(null);
    setDialogOpen(true);
  };

  const openEdit = (subject: Subject) => {
    setEditingSubjectId(subject.id);
    setDialogOpen(true);
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      {/* ── Left: Subject list ── */}
      <Card className="rounded-2xl border-border/70 bg-card/85 shadow-soft">
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle className="text-base">Subjects</CardTitle>
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Add
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {sortedSubjects.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Create subjects to start timer-linked tracking.
            </p>
          ) : (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="space-y-2"
            >
              {sortedSubjects.map((subject) => {
                const totalMs = totalsBySubject.get(subject.id) ?? 0;
                const selected = selectedSubject?.id === subject.id;

                return (
                  <motion.div key={subject.id} variants={itemVariants}>
                    <button
                      type="button"
                      onClick={() => setSelectedSubjectId(subject.id)}
                      className={`w-full rounded-xl border p-3 text-left transition ${
                        selected
                          ? "border-primary/50 bg-primary/5"
                          : "border-border/60 bg-background/70"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: subject.color }}
                            />
                            <p className="text-sm font-semibold">{subject.name}</p>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatDuration(totalMs)}
                          </p>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              openEdit(subject);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteSubject(subject.id);
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </button>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </CardContent>
      </Card>

      {/* ── Right: Subject Detail ── */}
      <Card className="rounded-2xl border-border/70 bg-card/85 shadow-soft">
        <CardHeader>
          <CardTitle className="text-base">Subject Detail</CardTitle>
        </CardHeader>
        <CardContent>
          {!selectedSubject ? (
            <p className="text-sm text-muted-foreground">
              Select a subject to view tasks and time.
            </p>
          ) : (
            <div className="space-y-4">
              {/* Header row */}
              <div className="flex items-center gap-2">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ backgroundColor: selectedSubject.color }}
                />
                <p className="text-lg font-semibold">{selectedSubject.name}</p>
                <Badge variant="secondary" className="rounded-full">
                  <Clock3 className="mr-1 h-3.5 w-3.5" />
                  {formatDuration(totalsBySubject.get(selectedSubject.id) ?? 0)}
                </Badge>
              </div>

              {/* Section heading */}
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                All Tasks
              </p>

              {/* Chronological task list (read-only) */}
              {chronologicalTasks.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No tasks linked to this subject yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {chronologicalTasks.map((task) => {
                    const timeTracked =
                      (task as any).totalTimeSpent ?? (task as any).timeSpent ?? 0;

                    return (
                      <div
                        key={task.id}
                        className="rounded-xl border border-border/60 bg-background/70 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-sm font-medium ${
                                task.completed
                                  ? "line-through text-muted-foreground"
                                  : ""
                              }`}
                            >
                              {task.title}
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-1.5">
                              <Badge
                                variant="outline"
                                className="rounded-full text-[11px]"
                              >
                                {task.priority}
                              </Badge>
                              <Badge
                                variant="outline"
                                className="rounded-full text-[11px]"
                              >
                                {taskTypeLabel(task)}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-1 text-right">
                            <span className="text-xs text-muted-foreground">
                              {new Date(task.createdAt).toLocaleDateString()}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {formatDuration(timeTracked)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Subject create / edit dialog */}
      <SubjectDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initialSubject={editingSubject}
        onSubmit={(name, color) => {
          if (editingSubject) {
            updateSubject(editingSubject.id, name, color);
          } else {
            addSubject(name, color);
          }
        }}
      />
    </div>
  );
}

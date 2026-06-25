"use client";

import { useState, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { LayoutList, LayoutDashboard, Plus, Search } from "lucide-react";
import { dashboardApi, tasksApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import type { DashboardTask, TaskStatus } from "@/types";
import TaskCard from "@/components/tasks/TaskCard";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "@/types";
import Link from "next/link";

type View = "list" | "kanban";

const COLUMN_COLORS: Record<TaskStatus, { header: string; dot: string; drop: string }> = {
  TODO:        { header: "border-red-200 bg-red-50",     dot: "bg-red-400",    drop: "ring-red-300" },
  IN_PROGRESS: { header: "border-orange-200 bg-orange-50", dot: "bg-orange-400", drop: "ring-orange-300" },
  DONE:        { header: "border-green-200 bg-green-50",  dot: "bg-green-400",  drop: "ring-green-300" },
};

export default function DashboardPage() {
  const { user } = useAuthStore();
  const queryClient = useQueryClient();
  const [view, setView] = useState<View>("list");
  const [search, setSearch] = useState("");

  const { data: assignedTasks, isLoading } = useQuery({
    queryKey: ["dashboard", "assigned-tasks"],
    queryFn: () => dashboardApi.getAssignedTasks().then((r) => r.data.data?.tasks ?? []),
  });

  // Mutation pour changer le statut d'une tâche via drag & drop
  const updateStatus = useMutation({
    mutationFn: ({ task, status }: { task: DashboardTask; status: TaskStatus }) =>
      tasksApi.update(task.projectId, task.id, { status }),
    onMutate: async ({ task, status }) => {
      // Mise à jour optimiste du cache
      await queryClient.cancelQueries({ queryKey: ["dashboard", "assigned-tasks"] });
      const previous = queryClient.getQueryData<DashboardTask[]>(["dashboard", "assigned-tasks"]);
      queryClient.setQueryData<DashboardTask[]>(["dashboard", "assigned-tasks"], (old) =>
        old?.map((t) => (t.id === task.id ? { ...t, status } : t)) ?? []
      );
      return { previous };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) {
        queryClient.setQueryData(["dashboard", "assigned-tasks"], ctx.previous);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["dashboard", "assigned-tasks"] });
    },
  });

  const filtered = assignedTasks?.filter(
    (t) =>
      !search ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description?.toLowerCase().includes(search.toLowerCase())
  ) ?? [];

  const grouped = (["TODO", "IN_PROGRESS", "DONE"] as TaskStatus[]).reduce(
    (acc, status) => {
      acc[status] = (assignedTasks ?? []).filter((t) => t.status === status);
      return acc;
    },
    {} as Record<TaskStatus, DashboardTask[]>
  );

  return (
    <div>
      {/* Header */}
      <div className="flex items-start justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            Bonjour {user?.name}, voici un aperçu de vos projets et tâches
          </p>
        </div>
        <Link href="/projects">
          <Button>
            <Plus size={16} aria-hidden="true" className="mr-1.5" />
            Créer un projet
          </Button>
        </Link>
      </div>

      {/* View toggle */}
      <div className="flex gap-2 mb-6" role="group" aria-label="Choisir la vue">
        <button
          onClick={() => setView("list")}
          aria-pressed={view === "list"}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-colors",
            view === "list"
              ? "bg-[#fff7ed] border-orange-200 text-[#c85500]"
              : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
          )}
        >
          <LayoutList size={16} aria-hidden="true" />
          Liste
        </button>
        <button
          onClick={() => setView("kanban")}
          aria-pressed={view === "kanban"}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-colors",
            view === "kanban"
              ? "bg-[#fff7ed] border-orange-200 text-[#c85500]"
              : "bg-white border-gray-200 text-gray-600 hover:bg-gray-50"
          )}
        >
          <LayoutDashboard size={16} aria-hidden="true" />
          Kanban
        </button>
      </div>

      {view === "list" ? (
        <ListView tasks={filtered} isLoading={isLoading} search={search} setSearch={setSearch} />
      ) : (
        <KanbanView
          grouped={grouped}
          isLoading={isLoading}
          onStatusChange={(task, status) => updateStatus.mutate({ task, status })}
        />
      )}
    </div>
  );
}

// ─── List View ────────────────────────────────────────────────────────────────

function ListView({
  tasks,
  isLoading,
  search,
  setSearch,
}: {
  tasks: DashboardTask[];
  isLoading: boolean;
  search: string;
  setSearch: (v: string) => void;
}) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
      <div className="flex items-center justify-between mb-5 flex-wrap gap-4">
        <div>
          <h2 className="font-semibold text-gray-900">Mes tâches assignées</h2>
          <p className="text-xs text-gray-400 mt-0.5">Par ordre de priorité</p>
        </div>
        <div className="relative">
          <label htmlFor="task-search" className="sr-only">Rechercher une tâche</label>
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden="true" />
          <input
            id="task-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une tâche"
            className="pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-400 w-56"
          />
        </div>
      </div>

      {isLoading ? (
        <ListSkeleton />
      ) : tasks.length === 0 ? (
        <p className="text-center text-gray-400 text-sm py-10">Aucune tâche assignée.</p>
      ) : (
        <ul className="space-y-3" role="list">
          {tasks.map((task) => (
            <li key={task.id}>
              <TaskCard task={task} projectId={task.projectId} showProject />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ─── Kanban View ──────────────────────────────────────────────────────────────

function KanbanView({
  grouped,
  isLoading,
  onStatusChange,
}: {
  grouped: Record<TaskStatus, DashboardTask[]>;
  isLoading: boolean;
  onStatusChange: (task: DashboardTask, status: TaskStatus) => void;
}) {
  const columns: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE"];
  // ID de la tâche en cours de drag
  const draggedTask = useRef<DashboardTask | null>(null);
  const [overColumn, setOverColumn] = useState<TaskStatus | null>(null);

  if (isLoading) return <ListSkeleton />;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4" aria-label="Tableau Kanban">
      {columns.map((status) => {
        const col = grouped[status];
        const colors = COLUMN_COLORS[status];
        const isOver = overColumn === status;

        return (
          <section
            key={status}
            aria-label={`Colonne ${STATUS_LABELS[status]}`}
            className={cn(
              "rounded-2xl border shadow-sm p-4 transition-all min-h-[200px]",
              "bg-white border-gray-100",
              isOver && `ring-2 ${colors.drop} bg-gray-50`
            )}
            onDragOver={(e) => {
              e.preventDefault();
              setOverColumn(status);
            }}
            onDragLeave={(e) => {
              // Ne reset que si on quitte vraiment la colonne (pas un enfant)
              if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                setOverColumn(null);
              }
            }}
            onDrop={(e) => {
              e.preventDefault();
              setOverColumn(null);
              if (draggedTask.current && draggedTask.current.status !== status) {
                onStatusChange(draggedTask.current, status);
              }
              draggedTask.current = null;
            }}
          >
            {/* En-tête colonne */}
            <div className={cn("flex items-center gap-2 mb-4 px-2 py-1.5 rounded-lg border", colors.header)}>
              <span className={cn("w-2 h-2 rounded-full flex-shrink-0", colors.dot)} aria-hidden="true" />
              <h2 className="font-semibold text-gray-800 text-sm flex-1">{STATUS_LABELS[status]}</h2>
              <span className="text-xs font-bold text-gray-500 bg-white rounded-full px-2 py-0.5 border">
                {col.length}
              </span>
            </div>

            {/* Tâches */}
            {col.length === 0 ? (
              <div className={cn(
                "flex items-center justify-center h-24 rounded-xl border-2 border-dashed transition-colors",
                isOver ? "border-gray-300 bg-gray-50" : "border-gray-100"
              )}>
                <p className="text-xs text-gray-300">Déposer ici</p>
              </div>
            ) : (
              <ul className="space-y-3" role="list">
                {col.map((task) => (
                  <li
                    key={task.id}
                    draggable
                    onDragStart={(e) => {
                      draggedTask.current = task;
                      e.dataTransfer.effectAllowed = "move";
                      // Légère opacité sur la carte draguée
                      (e.currentTarget as HTMLElement).style.opacity = "0.5";
                    }}
                    onDragEnd={(e) => {
                      (e.currentTarget as HTMLElement).style.opacity = "1";
                      draggedTask.current = null;
                      setOverColumn(null);
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <TaskCard task={task} projectId={task.projectId} showProject />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Chargement">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />
      ))}
    </div>
  );
}

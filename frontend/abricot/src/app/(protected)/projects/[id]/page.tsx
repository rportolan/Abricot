"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Plus, ArrowLeft, MoreHorizontal, Calendar, ChevronDown, ChevronUp, MessageSquare, Search, LayoutList } from "lucide-react";
import { projectsApi, tasksApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import type { Task, User, TaskStatus } from "@/types";
import Button from "@/components/ui/Button";
import TaskModal from "@/components/tasks/TaskModal";
import DeleteConfirmModal from "@/components/projects/DeleteConfirmModal";
import ProjectModal from "@/components/projects/ProjectModal";
import StatusBadge from "@/components/ui/StatusBadge";
import { cn } from "@/lib/utils";
import { STATUS_LABELS } from "@/types";

const STATUS_OPTIONS: TaskStatus[] = ["TODO", "IN_PROGRESS", "DONE"];
type TaskView = "list" | "calendar";

export default function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [createTaskOpen, setCreateTaskOpen] = useState(false);
  const [editTask, setEditTask] = useState<Task | null>(null);
  const [deleteTask, setDeleteTask] = useState<Task | null>(null);
  const [editProjectOpen, setEditProjectOpen] = useState(false);
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false);
  const [expandedComments, setExpandedComments] = useState<Set<string>>(new Set());
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "ALL">("ALL");
  const [search, setSearch] = useState("");
  const [taskView, setTaskView] = useState<TaskView>("list");

  const { data: project, isLoading } = useQuery({
    queryKey: ["project", id],
    queryFn: () => projectsApi.getOne(id).then((r) => r.data.data?.project!),
  });

  const { data: tasks } = useQuery({
    queryKey: ["tasks", id],
    queryFn: () => tasksApi.getAll(id).then((r) => r.data.data?.tasks ?? []),
    enabled: !!id,
  });

  const deleteTaskMutation = useMutation({
    mutationFn: (taskId: string) => tasksApi.delete(id, taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", id] });
      toast.success("Tâche supprimée");
      setDeleteTask(null);
    },
    onError: () => toast.error("Erreur lors de la suppression"),
  });

  const deleteProjectMutation = useMutation({
    mutationFn: () => projectsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Projet supprimé");
      router.push("/projects");
    },
    onError: () => toast.error("Erreur lors de la suppression"),
  });

  if (isLoading) return <ProjectDetailSkeleton />;
  if (!project) return <div>Projet introuvable</div>;

  const isAdmin =
    project.ownerId === user?.id ||
    project.userRole === "ADMIN" ||
    project.members?.some((m) => m.userId === user?.id && m.role === "ADMIN");

  const isContributor = isAdmin || project.members?.some((m) => m.userId === user?.id);

  const projectMembers: User[] = Array.from(
    new Map(
      [
        ...(project.owner ? [project.owner] : []),
        ...(project.members?.map((m) => m.user).filter((u): u is User => !!u) ?? []),
      ].map((u) => [u.id, u])
    ).values()
  );

  const filteredTasks = (tasks ?? []).filter((t) => {
    const matchStatus = statusFilter === "ALL" || t.status === statusFilter;
    const matchSearch =
      !search ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      t.description?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchSearch;
  });

  const toggleComments = (taskId: string) => {
    setExpandedComments((prev) => {
      const next = new Set(prev);
      next.has(taskId) ? next.delete(taskId) : next.add(taskId);
      return next;
    });
  };

  const totalMembers = (project.members?.length ?? 0) + 1;

  return (
    <div className="max-w-3xl mx-auto">

      {/* Header projet : flèche + titre + description */}
      <div className="flex items-start justify-between gap-4 mb-6">
        <div className="flex items-start gap-3">
          <Link
            href="/projects"
            className="mt-1 text-gray-400 hover:text-gray-700 transition-colors focus-visible:outline-none"
            aria-label="Retour aux projets"
          >
            <ArrowLeft size={18} aria-hidden="true" />
          </Link>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-xl font-bold text-gray-900">{project.name}</h1>
              {isAdmin && (
                <button
                  onClick={() => setEditProjectOpen(true)}
                  className="text-xs text-[#c85500] hover:underline font-medium"
                >
                  Modifier
                </button>
              )}
            </div>
            <p className="text-sm text-gray-400">{project.description}</p>
          </div>
        </div>
        {isContributor && (
          <Button
            onClick={() => setCreateTaskOpen(true)}
            className="!bg-gray-900 hover:!bg-gray-800 !text-white flex-shrink-0"
            size="sm"
          >
            <Plus size={14} aria-hidden="true" className="mr-1.5" />
            Créer une tâche
          </Button>
        )}
      </div>

      {/* Barre contributeurs — fond gris, tout sur une ligne */}
      <div className="bg-gray-100 rounded-2xl px-5 py-3 mb-6 flex items-center gap-4 flex-wrap">
        <span className="text-sm font-medium text-gray-700 flex-shrink-0">
          Contributeurs{" "}
          <span className="text-gray-400 font-normal">{totalMembers} personne{totalMembers > 1 ? "s" : ""}</span>
        </span>
        {/* Séparateur */}
        <div className="h-4 w-px bg-gray-300 flex-shrink-0" />
        {/* Owner */}
        <div className="flex items-center gap-1.5">
          <span className="w-6 h-6 rounded-full bg-[#c85500] text-white text-xs font-bold flex items-center justify-center flex-shrink-0">
            {(project.owner?.name ?? user?.name ?? "?")[0].toUpperCase()}
          </span>
          <span className="text-xs px-2 py-0.5 rounded-full bg-orange-100 text-orange-600 font-medium">
            Propriétaire
          </span>
        </div>
        {/* Autres membres */}
        {project.members?.map((m) => (
          <div key={m.id} className="flex items-center gap-1.5">
            <span className="w-6 h-6 rounded-full bg-gray-300 text-gray-600 text-xs font-bold flex items-center justify-center flex-shrink-0">
              {(m.user?.name ?? "?")[0].toUpperCase()}
            </span>
            <span className="text-xs text-gray-600">{m.user?.name ?? "Membre"}</span>
          </div>
        ))}
      </div>

      {/* Section tâches */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
        {/* En-tête tâches */}
        <div className="flex items-start justify-between gap-4 mb-5 flex-wrap">
          <div>
            <h2 className="font-bold text-gray-900">Tâches</h2>
            <p className="text-xs text-gray-400 mt-0.5">Par ordre de priorité</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Boutons Liste / Calendrier */}
            <div className="flex items-center border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => setTaskView("list")}
                aria-pressed={taskView === "list"}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors",
                  taskView === "list"
                    ? "bg-orange-50 text-[#c85500]"
                    : "bg-white text-gray-500 hover:bg-gray-50"
                )}
              >
                <LayoutList size={13} aria-hidden="true" />
                Liste
              </button>
              <button
                onClick={() => setTaskView("calendar")}
                aria-pressed={taskView === "calendar"}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border-l border-gray-200 transition-colors",
                  taskView === "calendar"
                    ? "bg-orange-50 text-[#c85500]"
                    : "bg-white text-gray-500 hover:bg-gray-50"
                )}
              >
                <Calendar size={13} aria-hidden="true" />
                Calendrier
              </button>
            </div>
            {/* Filtre statut */}
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as TaskStatus | "ALL")}
                className="appearance-none pl-3 pr-8 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 bg-white text-gray-600 cursor-pointer"
                aria-label="Filtrer par statut"
              >
                <option value="ALL">Statut</option>
                {STATUS_OPTIONS.map((s) => (
                  <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                ))}
              </select>
              <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
            {/* Recherche */}
            <div className="relative">
              <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher une tâche"
                className="pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 w-44"
              />
            </div>
          </div>
        </div>

        {/* Liste des tâches */}
        {filteredTasks.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-10">Aucune tâche.</p>
        ) : (
          <ul className="space-y-3" role="list">
            {filteredTasks.map((task) => (
              <li key={task.id}>
                <TaskRow
                  task={task}
                  projectId={id}
                  isContributor={!!isContributor}
                  commentsExpanded={expandedComments.has(task.id)}
                  onToggleComments={() => toggleComments(task.id)}
                  onEdit={() => setEditTask(task)}
                  onDelete={() => setDeleteTask(task)}
                  projectMembers={projectMembers}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Modals */}
      <TaskModal open={createTaskOpen} onClose={() => setCreateTaskOpen(false)} projectId={id} members={projectMembers} />
      <TaskModal open={!!editTask} onClose={() => setEditTask(null)} projectId={id} members={projectMembers} task={editTask} />
      <DeleteConfirmModal
        open={!!deleteTask}
        onClose={() => setDeleteTask(null)}
        onConfirm={() => deleteTaskMutation.mutate(deleteTask!.id)}
        loading={deleteTaskMutation.isPending}
        title="Supprimer la tâche"
        description={`Supprimer "${deleteTask?.title}" ? Cette action est irréversible.`}
      />
      <ProjectModal open={editProjectOpen} onClose={() => setEditProjectOpen(false)} project={project} />
      <DeleteConfirmModal
        open={deleteProjectOpen}
        onClose={() => setDeleteProjectOpen(false)}
        onConfirm={() => deleteProjectMutation.mutate()}
        loading={deleteProjectMutation.isPending}
        title="Supprimer le projet"
        description={`Supprimer "${project.name}" et toutes ses tâches ? Cette action est irréversible.`}
      />
    </div>
  );
}

// ─── Task Row ─────────────────────────────────────────────────────────────────

function TaskRow({
  task,
  projectId,
  isContributor,
  commentsExpanded,
  onToggleComments,
  onEdit,
  onDelete,
  projectMembers,
}: {
  task: Task;
  projectId: string;
  isContributor: boolean;
  commentsExpanded: boolean;
  onToggleComments: () => void;
  onEdit: () => void;
  onDelete: () => void;
  projectMembers: User[];
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  const dueDateFormatted = task.dueDate
    ? format(new Date(task.dueDate), "d MMM", { locale: fr })
    : null;

  const assignees = task.assignees ?? [];

  return (
    <article className="border border-gray-100 rounded-xl overflow-hidden">
      {/* Corps de la tâche */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3 mb-2">
          <div className="flex items-center gap-2 flex-wrap">
            <Link
              href={`/projects/${projectId}/tasks/${task.id}`}
              className="font-semibold text-gray-900 text-sm hover:text-[#c85500] transition-colors"
            >
              {task.title}
            </Link>
            <StatusBadge status={task.status} />
          </div>
          {/* Menu "..." */}
          {isContributor && (
            <div className="relative flex-shrink-0">
              <button
                onClick={() => setMenuOpen((v) => !v)}
                className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 transition-colors"
                aria-label="Actions"
              >
                <MoreHorizontal size={16} />
              </button>
              {menuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuOpen(false)} />
                  <div className="absolute right-0 top-8 z-20 bg-white border border-gray-100 rounded-xl shadow-lg py-1 w-32">
                    <button
                      onClick={() => { setMenuOpen(false); onEdit(); }}
                      className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      Modifier
                    </button>
                    <button
                      onClick={() => { setMenuOpen(false); onDelete(); }}
                      className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                    >
                      Supprimer
                    </button>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {task.description && (
          <p className="text-xs text-gray-400 mb-3">{task.description}</p>
        )}

        <div className="space-y-1.5 text-xs text-gray-500">
          {dueDateFormatted && (
            <div className="flex items-center gap-1.5">
              <span className="text-gray-400">Échéance :</span>
              <Calendar size={12} className="text-gray-400" aria-hidden="true" />
              <span>{dueDateFormatted}</span>
            </div>
          )}
          {assignees.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-gray-400">Assigné à :</span>
              {assignees.map((a) => {
                const name = a.user?.name || a.user?.email ||
                  projectMembers.find((m) => m.id === a.user?.id)?.name || "—";
                const initials = name[0]?.toUpperCase() ?? "?";
                return (
                  <span key={a.id} className="flex items-center gap-1">
                    <span className="w-5 h-5 rounded-full bg-gray-200 text-gray-600 text-xs font-bold flex items-center justify-center">
                      {initials}
                    </span>
                    <span className="text-gray-600">{name}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Accordéon commentaires */}
      <button
        onClick={onToggleComments}
        className="w-full flex items-center justify-between px-4 py-2.5 bg-gray-50 border-t border-gray-100 text-xs text-gray-500 hover:bg-gray-100 transition-colors"
        aria-expanded={commentsExpanded}
      >
        <span className="flex items-center gap-1.5">
          <MessageSquare size={12} aria-hidden="true" />
          Commentaires ({task._count?.comments ?? task.comments?.length ?? 0})
        </span>
        {commentsExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
      </button>
      {commentsExpanded && (
        <div className="px-4 py-3 bg-gray-50 border-t border-gray-100 text-xs text-gray-400 text-center">
          <Link
            href={`/projects/${projectId}/tasks/${task.id}`}
            className="text-[#c85500] hover:underline font-medium"
          >
            Voir tous les commentaires →
          </Link>
        </div>
      )}
    </article>
  );
}

function ProjectDetailSkeleton() {
  return (
    <div className="max-w-3xl mx-auto animate-pulse">
      <div className="h-4 w-24 bg-gray-200 rounded mb-6" />
      <div className="h-6 w-64 bg-gray-200 rounded mb-2" />
      <div className="h-4 w-full bg-gray-100 rounded mb-8" />
      <div className="h-14 bg-white rounded-2xl mb-6" />
      <div className="space-y-3">
        {[1, 2, 3].map((i) => <div key={i} className="h-32 bg-white rounded-xl" />)}
      </div>
    </div>
  );
}

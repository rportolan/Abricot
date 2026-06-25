"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { ArrowLeft, Send, Trash2, Pencil } from "lucide-react";
import { tasksApi, commentsApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import StatusBadge from "@/components/ui/StatusBadge";
import Button from "@/components/ui/Button";
import TaskModal from "@/components/tasks/TaskModal";
import DeleteConfirmModal from "@/components/projects/DeleteConfirmModal";
import { projectsApi } from "@/lib/api";
import type { User } from "@/types";

export default function TaskDetailPage() {
  const { id: projectId, taskId } = useParams<{ id: string; taskId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const [comment, setComment] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const { data: task, isLoading } = useQuery({
    queryKey: ["task", projectId, taskId],
    queryFn: () => tasksApi.getOne(projectId, taskId).then((r) => r.data.data?.task!),
  });

  const { data: comments } = useQuery({
    queryKey: ["comments", projectId, taskId],
    queryFn: () =>
      commentsApi.getAll(projectId, taskId).then((r) => r.data.data?.comments ?? []),
    enabled: !!taskId,
  });

  const { data: project } = useQuery({
    queryKey: ["project", projectId],
    queryFn: () => projectsApi.getOne(projectId).then((r) => r.data.data?.project!),
  });

  // Owner + contributeurs → User[] pour TaskModal
  const projectMembers: User[] = Array.from(
    new Map(
      [
        ...(project?.owner ? [project.owner] : []),
        ...(project?.members?.map((m) => m.user).filter((u): u is User => !!u) ?? []),
      ].map((u) => [u.id, u])
    ).values()
  );

  // Pour résoudre les noms des assignés dans l'affichage
  const resolveUser = (id: string) => projectMembers.find((u) => u.id === id);

  const addComment = useMutation({
    mutationFn: () => commentsApi.create(projectId, taskId, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", projectId, taskId] });
      setComment("");
    },
    onError: () => toast.error("Impossible d'ajouter le commentaire"),
  });

  const deleteComment = useMutation({
    mutationFn: (commentId: string) =>
      commentsApi.delete(projectId, taskId, commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", projectId, taskId] });
      toast.success("Commentaire supprimé");
    },
    onError: () => toast.error("Erreur"),
  });

  const deleteTask = useMutation({
    mutationFn: () => tasksApi.delete(projectId, taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      toast.success("Tâche supprimée");
      router.push(`/projects/${projectId}`);
    },
  });

  const isAdmin =
    project?.ownerId === user?.id ||
    project?.members?.some((m) => m.userId === user?.id && m.role === "ADMIN");

  const isContributor =
    isAdmin ||
    project?.members?.some((m) => m.userId === user?.id);

  if (isLoading || !task) {
    return (
      <div className="animate-pulse" aria-busy="true">
        <div className="h-4 w-32 bg-gray-200 rounded mb-6" />
        <div className="h-8 w-2/3 bg-gray-200 rounded mb-4" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <Link
        href={`/projects/${projectId}`}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 mb-6 focus-visible:outline-none focus-visible:underline"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Retour au projet
      </Link>

      {/* Task header */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              <h1 className="text-xl font-bold text-gray-900">{task.title}</h1>
              <StatusBadge status={task.status} />
            </div>
            {task.description && (
              <p className="text-sm text-gray-600">{task.description}</p>
            )}
          </div>
          {isContributor && (
            <div className="flex gap-2 flex-shrink-0">
              <button
                onClick={() => setEditOpen(true)}
                aria-label="Modifier la tâche"
                className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
              >
                <Pencil size={16} aria-hidden="true" />
              </button>
              <button
                onClick={() => setDeleteOpen(true)}
                aria-label="Supprimer la tâche"
                className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                <Trash2 size={16} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        <dl className="grid grid-cols-2 gap-4 text-sm border-t border-gray-100 pt-4">
          {task.dueDate && (
            <div>
              <dt className="text-gray-400 text-xs mb-0.5">Échéance</dt>
              <dd className="font-medium">
                {format(new Date(task.dueDate), "d MMMM yyyy", { locale: fr })}
              </dd>
            </div>
          )}
          {task.assignees && task.assignees.length > 0 && (
            <div>
              <dt className="text-gray-400 text-xs mb-1">Assigné à</dt>
              <dd className="flex flex-wrap gap-1.5">
                {task.assignees.map((a) => {
                  const label = a.user?.name || a.user?.email || resolveUser(a.user?.id)?.name || "—";
                  return (
                    <span
                      key={a.id}
                      className="inline-flex items-center gap-1 bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded-full"
                    >
                      {label}
                    </span>
                  );
                })}
              </dd>
            </div>
          )}
        </dl>
      </div>

      {/* Comments */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
        <h2 className="font-semibold text-gray-900 mb-4">
          Commentaires ({comments?.length ?? 0})
        </h2>

        {comments && comments.length > 0 ? (
          <ul className="space-y-4 mb-6" role="list">
            {comments.map((c) => (
              <li
                key={c.id}
                className="flex gap-3"
              >
                <div
                  className="w-8 h-8 rounded-full bg-gray-200 text-gray-600 font-bold text-xs flex items-center justify-center flex-shrink-0"
                  aria-hidden="true"
                >
                  {(c.author?.name ?? "?")[0].toUpperCase()}
                </div>
                <div className="flex-1 bg-gray-50 rounded-xl p-3">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-semibold text-gray-700">
                      {c.author?.name ?? "Utilisateur"}
                    </span>
                    <div className="flex items-center gap-2">
                      <time
                        dateTime={c.createdAt}
                        className="text-xs text-gray-400"
                      >
                        {format(new Date(c.createdAt), "d MMM, HH:mm", {
                          locale: fr,
                        })}
                      </time>
                      {c.authorId === user?.id && (
                        <button
                          onClick={() => deleteComment.mutate(c.id)}
                          aria-label="Supprimer ce commentaire"
                          className="text-gray-300 hover:text-red-500 transition-colors focus-visible:outline-none"
                        >
                          <Trash2 size={12} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-sm text-gray-700">{c.content}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-400 mb-6">
            Aucun commentaire pour l&apos;instant.
          </p>
        )}

        {/* Add comment */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (comment.trim()) addComment.mutate();
          }}
          className="flex gap-3"
        >
          <label htmlFor="new-comment" className="sr-only">
            Ajouter un commentaire
          </label>
          <input
            id="new-comment"
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Ajouter un commentaire..."
            className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400"
          />
          <Button
            type="submit"
            size="sm"
            loading={addComment.isPending}
            disabled={!comment.trim()}
            aria-label="Envoyer le commentaire"
          >
            <Send size={14} aria-hidden="true" />
          </Button>
        </form>
      </div>

      <TaskModal
        open={editOpen}
        onClose={() => setEditOpen(false)}
        projectId={projectId}
        members={projectMembers}
        task={task}
      />
      <DeleteConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={() => deleteTask.mutate()}
        loading={deleteTask.isPending}
        title="Supprimer la tâche"
        description={`Supprimer "${task.title}" ? Cette action est irréversible.`}
      />
    </div>
  );
}

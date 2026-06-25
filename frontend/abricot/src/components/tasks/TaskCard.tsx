"use client";

import { useState } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Calendar, MessageSquare, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import StatusBadge from "@/components/ui/StatusBadge";
import type { Task } from "@/types";
import { cn } from "@/lib/utils";

interface TaskCardProps {
  task: Task;
  projectId: string;
  canEdit?: boolean;
  canDelete?: boolean;
  onEdit?: (task: Task) => void;
  onDelete?: (task: Task) => void;
  showProject?: boolean;
}

export default function TaskCard({
  task,
  projectId,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
  showProject,
}: TaskCardProps) {
  const [expanded, setExpanded] = useState(false);

  const dueDateFormatted = task.dueDate
    ? format(new Date(task.dueDate), "d MMM", { locale: fr })
    : null;

  return (
    <article
      className={cn(
        "bg-white rounded-xl border border-gray-100 shadow-sm p-5",
        "hover:shadow-md transition-shadow"
      )}
    >
      <div className="flex items-start gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 mb-1">
            <h3 className="font-semibold text-gray-900 text-sm leading-snug">
              {task.title}
            </h3>
            <StatusBadge status={task.status} className="flex-shrink-0" />
          </div>
          {task.description && (
            <p className="text-xs text-gray-500 line-clamp-1 mb-2">
              {task.description}
            </p>
          )}
        </div>
      </div>

      {/* Ligne du bas : infos + actions + bouton Voir */}
      <div className="flex items-center justify-between mt-4 gap-3 h-7">
        {/* Infos projet / date / commentaires */}
        <div className="flex items-center gap-3 text-xs text-gray-400 overflow-hidden">
          {showProject && task.project && (
            <span className="flex items-center gap-1 min-w-0">
              <span aria-hidden="true" className="flex-shrink-0">📁</span>
              <span className="truncate">{task.project.name}</span>
            </span>
          )}
          {dueDateFormatted && (
            <span className="flex items-center gap-1 flex-shrink-0">
              <Calendar size={12} aria-hidden="true" />
              {dueDateFormatted}
            </span>
          )}
          <span className="flex items-center gap-1 flex-shrink-0">
            <MessageSquare size={12} aria-hidden="true" />
            {task._count?.comments ?? task.comments?.length ?? 0}
          </span>
        </div>

        {/* Actions + bouton Voir */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {canEdit && onEdit && (
            <button
              onClick={() => onEdit(task)}
              aria-label={`Modifier la tâche "${task.title}"`}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
            >
              <Pencil size={13} aria-hidden="true" />
            </button>
          )}
          {canDelete && onDelete && (
            <button
              onClick={() => onDelete(task)}
              aria-label={`Supprimer la tâche "${task.title}"`}
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
            >
              <Trash2 size={13} aria-hidden="true" />
            </button>
          )}
          <Link
            href={`/projects/${projectId}/tasks/${task.id}`}
            className="px-4 py-1.5 bg-[#1a1a1a] text-white text-xs font-semibold rounded-lg hover:bg-[#333] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
          >
            Voir
          </Link>
        </div>
      </div>
    </article>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus, Pencil, Trash2, FolderOpen, ChevronRight, Users } from "lucide-react";
import { projectsApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import type { Project } from "@/types";
import Button from "@/components/ui/Button";
import ProjectModal from "@/components/projects/ProjectModal";
import DeleteConfirmModal from "@/components/projects/DeleteConfirmModal";

export default function ProjectsPage() {
  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const [createOpen, setCreateOpen] = useState(false);
  const [editProject, setEditProject] = useState<Project | null>(null);
  const [deleteProject, setDeleteProject] = useState<Project | null>(null);

  const { data: projects, isLoading } = useQuery({
    queryKey: ["projects"],
    queryFn: () => projectsApi.getAll().then((r) => r.data.data?.projects ?? []),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => projectsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Projet supprimé");
      setDeleteProject(null);
    },
    onError: () => toast.error("Erreur lors de la suppression"),
  });

  return (
    <div>
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Mes projets</h1>
          <p className="text-gray-500 text-sm mt-1">Gérez vos projets</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus size={16} aria-hidden="true" className="mr-1.5" />
          Créer un projet
        </Button>
      </div>

      {isLoading ? (
        <ProjectsSkeleton />
      ) : !projects?.length ? (
        <EmptyState onCreate={() => setCreateOpen(true)} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" role="list">
          {projects.map((project) => {
            const isAdmin =
              project.ownerId === user?.id ||
              project.userRole === "ADMIN" ||
              project.members?.some(
                (m) => m.userId === user?.id && m.role === "ADMIN"
              );

            return (
              <li key={project.id}>
                <article className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 hover:shadow-md transition-shadow h-full flex flex-col gap-4">

                  {/* En-tête : nom + actions */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="font-semibold text-gray-900 text-sm leading-snug line-clamp-1">
                        {project.name}
                      </h2>
                      <p className="text-xs text-gray-400 mt-1 line-clamp-2">
                        {project.description}
                      </p>
                    </div>
                    {isAdmin && (
                      <div className="flex items-center gap-1 flex-shrink-0">
                        <button
                          onClick={() => setEditProject(project)}
                          aria-label={`Modifier ${project.name}`}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                        >
                          <Pencil size={13} aria-hidden="true" />
                        </button>
                        <button
                          onClick={() => setDeleteProject(project)}
                          aria-label={`Supprimer ${project.name}`}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                        >
                          <Trash2 size={13} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Progression */}
                  <div>
                    <div className="flex items-center justify-between text-xs text-gray-400 mb-1.5">
                      <span>Progression</span>
                      <span>
                        {project._count?.tasks
                          ? Math.round(
                              ((project.tasks?.filter((t) => t.status === "DONE").length ?? 0) /
                                project._count.tasks) *
                                100
                            )
                          : 0}%
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#c85500] rounded-full transition-all"
                        style={{
                          width: `${
                            project._count?.tasks
                              ? Math.round(
                                  ((project.tasks?.filter((t) => t.status === "DONE").length ?? 0) /
                                    project._count.tasks) *
                                    100
                                )
                              : 0
                          }%`,
                        }}
                      />
                    </div>
                    <p className="text-xs text-gray-400 mt-1.5">
                      {project.tasks?.filter((t) => t.status === "DONE").length ?? 0}/
                      {project._count?.tasks ?? 0} tâches terminées
                    </p>
                  </div>

                  {/* Équipe */}
                  <div className="mt-auto">
                    <div className="flex items-center gap-1.5 text-xs text-gray-400 mb-2">
                      <Users size={13} aria-hidden="true" />
                      <span>Équipe ({(project.members?.length ?? 0) + 1})</span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Owner */}
                      <span
                        className="w-7 h-7 rounded-full bg-[#c85500] text-white text-xs font-bold flex items-center justify-center flex-shrink-0"
                        title={project.owner?.name ?? "Propriétaire"}
                        aria-label={project.owner?.name ?? "Propriétaire"}
                      >
                        {(project.owner?.name ?? "?")[0].toUpperCase()}
                      </span>
                      {/* Badge propriétaire — toujours affiché à côté de l'avatar owner */}
                      <span className="px-2.5 py-0.5 rounded-full bg-orange-100 text-orange-600 text-xs font-medium">
                        Propriétaire
                      </span>
                      {/* Autres membres */}
                      {project.members
                        ?.filter((m) => m.userId !== user?.id)
                        .slice(0, 3)
                        .map((m) => (
                          <span
                            key={m.id}
                            className="w-7 h-7 rounded-full bg-gray-200 text-gray-600 text-xs font-bold flex items-center justify-center flex-shrink-0"
                            title={m.user?.name ?? m.userId}
                            aria-label={m.user?.name ?? "Membre"}
                          >
                            {(m.user?.name ?? "?")[0].toUpperCase()}
                          </span>
                        ))}
                    </div>
                  </div>

                  {/* Lien Voir */}
                  <Link
                    href={`/projects/${project.id}`}
                    className="flex items-center gap-1 text-xs font-medium text-[#c85500] hover:underline focus-visible:outline-none focus-visible:underline self-end"
                    aria-label={`Voir le projet ${project.name}`}
                  >
                    Voir
                    <ChevronRight size={13} aria-hidden="true" />
                  </Link>

                </article>
              </li>
            );
          })}
        </ul>
      )}

      <ProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
      />
      <ProjectModal
        open={!!editProject}
        onClose={() => setEditProject(null)}
        project={editProject}
      />
      <DeleteConfirmModal
        open={!!deleteProject}
        onClose={() => setDeleteProject(null)}
        onConfirm={() => deleteMutation.mutate(deleteProject!.id)}
        loading={deleteMutation.isPending}
        title="Supprimer le projet"
        description={`Êtes-vous sûr de vouloir supprimer "${deleteProject?.name}" ? Cette action est irréversible.`}
      />
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="text-center py-20">
      <FolderOpen
        size={48}
        className="mx-auto text-gray-300 mb-4"
        aria-hidden="true"
      />
      <h2 className="text-lg font-semibold text-gray-700 mb-2">
        Aucun projet pour l&apos;instant
      </h2>
      <p className="text-gray-400 text-sm mb-6">
        Créez votre premier projet et invitez des collaborateurs.
      </p>
      <Button onClick={onCreate}>
        <Plus size={16} aria-hidden="true" className="mr-1.5" />
        Créer un projet
      </Button>
    </div>
  );
}

function ProjectsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Chargement des projets">
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className="bg-white rounded-2xl border border-gray-100 p-6 h-40 animate-pulse"
        >
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-3" />
          <div className="h-3 bg-gray-100 rounded w-full mb-2" />
          <div className="h-3 bg-gray-100 rounded w-2/3" />
        </div>
      ))}
    </div>
  );
}

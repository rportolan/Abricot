"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import MultiSelect from "@/components/ui/MultiSelect";
import { projectsApi, usersApi } from "@/lib/api";
import type { Project } from "@/types";

const schema = z.object({
  name: z.string().min(1, "Titre requis"),
  description: z.string().min(1, "Description requise"),
});

type FormData = z.infer<typeof schema>;

interface ProjectModalProps {
  open: boolean;
  onClose: () => void;
  project?: Project | null;
}

export default function ProjectModal({ open, onClose, project }: ProjectModalProps) {
  const queryClient = useQueryClient();
  const isEditing = !!project;
  const [contributorIds, setContributorIds] = useState<string[]>([]);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", description: "" },
  });

  // Charge tous les users dès l'ouverture, filtre côté client via MultiSelect
  const { data: usersData } = useQuery({
    queryKey: ["users-all"],
    queryFn: () => usersApi.search("").then((r) => r.data.data?.users ?? []),
    enabled: open,
    staleTime: 60_000, // cache 1 min
  });

  const userOptions =
    usersData?.map((u) => ({ value: u.id, label: u.name || u.email })) ?? [];

  useEffect(() => {
    if (open) {
      if (project) {
        reset({ name: project.name, description: project.description });
        const memberIds =
          project.members?.filter((m) => m.role === "CONTRIBUTOR").map((m) => m.userId) ?? [];
        setContributorIds(memberIds);
      } else {
        reset({ name: "", description: "" });
        setContributorIds([]);
      }
    }
  }, [open, project, reset]);

  /** Résout un userId en email via usersData déjà chargé */
  const emailOf = (uid: string) =>
    usersData?.find((u) => u.id === uid)?.email ?? "";

  const createMutation = useMutation({
    mutationFn: async (data: FormData) => {
      // 1. Créer le projet
      const res = await projectsApi.create({ name: data.name, description: data.description });
      const newProjectId = res.data.data?.project.id!;
      // 2. Ajouter les contributeurs via l'endpoint dédié (le backend attend un email)
      await Promise.all(
        contributorIds
          .map(emailOf)
          .filter(Boolean)
          .map((email) => projectsApi.addContributor(newProjectId, email))
      );
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      toast.success("Projet créé !");
      onClose();
    },
    onError: () => toast.error("Erreur lors de la création"),
  });

  const updateMutation = useMutation({
    mutationFn: async (data: FormData) => {
      // 1. Mettre à jour nom / description
      const res = await projectsApi.update(project!.id, { name: data.name, description: data.description });
      // 2. Diff contributeurs : ajouter les nouveaux, supprimer les retirés
      const currentIds =
        project!.members
          ?.filter((m) => m.role === "CONTRIBUTOR")
          .map((m) => m.userId) ?? [];
      const toAdd = contributorIds.filter((id) => !currentIds.includes(id));
      const toRemove = currentIds.filter((id) => !contributorIds.includes(id));
      await Promise.all([
        ...toAdd
          .map(emailOf)
          .filter(Boolean)
          .map((email) => projectsApi.addContributor(project!.id, email)),
        ...toRemove.map((uid) => projectsApi.removeContributor(project!.id, uid)),
      ]);
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projects"] });
      queryClient.invalidateQueries({ queryKey: ["project", project!.id] });
      toast.success("Projet modifié !");
      onClose();
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      toast.error(msg ?? "Erreur lors de la modification");
    },
  });

  const onSubmit = (data: FormData) => {
    if (isEditing) updateMutation.mutate(data);
    else createMutation.mutate(data);
  };

  return (
    <Modal open={open} onClose={onClose} title={isEditing ? "Modifier un projet" : "Créer un projet"}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Input
          id="project-name"
          label="Titre"
          placeholder="Mon projet"
          required
          error={errors.name?.message}
          {...register("name")}
        />
        <Input
          id="project-description"
          label="Description"
          placeholder="Décrivez votre projet..."
          required
          error={errors.description?.message}
          {...register("description")}
        />
        {/* Le champ de recherche est intégré directement dans le dropdown */}
        <MultiSelect
          id="project-contributors"
          label="Contributeurs"
          options={userOptions}
          value={contributorIds}
          onChange={setContributorIds}
          placeholder="Choisir un ou plusieurs collaborateurs"
          searchPlaceholder="Rechercher un collaborateur..."
        />

        <div className="pt-2">
          <Button type="submit" loading={createMutation.isPending || updateMutation.isPending} variant="secondary" className="w-full">
            {isEditing ? "Enregistrer" : "Ajouter un projet"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import MultiSelect from "@/components/ui/MultiSelect";
import { tasksApi } from "@/lib/api";
import type { Task, TaskStatus, User } from "@/types";
import { cn } from "@/lib/utils";

const schema = z.object({
  title: z.string().min(1, "Titre requis"),
  description: z.string().optional(),
  dueDate: z.string().optional(),
});

type FormData = z.infer<typeof schema>;

const STATUS_OPTIONS: { value: TaskStatus; label: string; color: string }[] = [
  { value: "TODO", label: "À faire", color: "bg-red-100 text-red-600 hover:bg-red-200 border-red-200" },
  { value: "IN_PROGRESS", label: "En cours", color: "bg-orange-100 text-orange-600 hover:bg-orange-200 border-orange-200" },
  { value: "DONE", label: "Terminée", color: "bg-green-100 text-green-600 hover:bg-green-200 border-green-200" },
];

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  projectId: string;
  /** Membres du projet (owner + contributeurs) déjà résolus par le parent */
  members: User[];
  task?: Task | null;
}

export default function TaskModal({
  open,
  onClose,
  projectId,
  members,
  task,
}: TaskModalProps) {
  const queryClient = useQueryClient();
  const isEditing = !!task;
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);
  const [status, setStatus] = useState<TaskStatus>("TODO");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  // Membres passés directement par le parent (owner + contributeurs) — pas d'appel API
  const memberOptions = members.map((u) => ({ value: u.id, label: u.name || u.email }));

  useEffect(() => {
    if (open) {
      if (task) {
        reset({
          title: task.title,
          description: task.description ?? "",
          dueDate: task.dueDate?.split("T")[0] ?? "",
        });
        // task.assignees = [{ id: joinId, user: { id, name, email } }]
        setAssigneeIds(task.assignees?.map((a) => a.user?.id ?? a.id) ?? []);
        setStatus(task.status);
      } else {
        reset({ title: "", description: "", dueDate: "" });
        setAssigneeIds([]);
        setStatus("TODO");
      }
    }
  }, [open, task, reset]);

  const createMutation = useMutation({
    mutationFn: async (data: FormData) => {
      // Le backend n'accepte pas status à la création → create puis update si besoin
      const res = await tasksApi.create(projectId, {
        title: data.title,
        description: data.description,
        dueDate: data.dueDate || undefined,
        assigneeIds,
      });
      const newTaskId = res.data.data?.task.id!;
      if (status !== "TODO") {
        await tasksApi.update(projectId, newTaskId, { status });
      }
      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Tâche créée !");
      onClose();
    },
    onError: () => toast.error("Erreur lors de la création"),
  });

  const updateMutation = useMutation({
    mutationFn: (data: FormData) =>
      tasksApi.update(projectId, task!.id, {
        title: data.title,
        description: data.description,
        dueDate: data.dueDate || undefined,
        assigneeIds,
        status,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Tâche modifiée !");
      onClose();
    },
    onError: () => toast.error("Erreur lors de la modification"),
  });

  const onSubmit = (data: FormData) => {
    if (isEditing) updateMutation.mutate(data);
    else createMutation.mutate(data);
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEditing ? "Modifier" : "Créer une tâche"}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
        <Input
          id="task-title"
          label="Titre"
          placeholder="Nom de la tâche"
          required={!isEditing}
          error={errors.title?.message}
          {...register("title")}
        />
        <Input
          id="task-description"
          label="Description"
          placeholder="Décrivez la tâche..."
          required={!isEditing}
          error={errors.description?.message}
          {...register("description")}
        />
        <Input
          id="task-dueDate"
          type="date"
          label="Échéance"
          required={!isEditing}
          error={errors.dueDate?.message}
          {...register("dueDate")}
        />
        <MultiSelect
          id="task-assignees"
          label="Assigné à :"
          options={memberOptions}
          value={assigneeIds}
          onChange={setAssigneeIds}
          placeholder="Choisir un ou plusieurs collaborateurs"
        />

        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Statut :</p>
          <div className="flex gap-2 flex-wrap" role="group" aria-label="Statut de la tâche">
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatus(opt.value)}
                aria-pressed={status === opt.value}
                className={cn(
                  "px-4 py-1.5 rounded-full text-sm font-medium border transition-all",
                  opt.color,
                  status === opt.value
                    ? "ring-2 ring-offset-1 ring-current"
                    : "opacity-60"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            loading={isPending}
            variant="secondary"
            className="w-full"
          >
            {isEditing ? "Enregistrer" : "+ Ajouter une tâche"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

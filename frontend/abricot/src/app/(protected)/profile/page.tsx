"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";

const profileSchema = z.object({
  name: z.string().min(2, "Nom trop court"),
  email: z.string().email("E-mail invalide"),
});

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Requis"),
    newPassword: z
      .string()
      .regex(
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
        "8 car. min, majuscule, chiffre et caractère spécial"
      ),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Les mots de passe ne correspondent pas",
    path: ["confirmPassword"],
  });

type ProfileForm = z.infer<typeof profileSchema>;
type PasswordForm = z.infer<typeof passwordSchema>;

export default function ProfilePage() {
  const { user, setUser } = useAuthStore();
  const queryClient = useQueryClient();

  const { data: profileData } = useQuery({
    queryKey: ["profile"],
    queryFn: () => authApi.getProfile().then((r) => r.data.data?.user),
  });

  const profileForm = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user?.name ?? "", email: user?.email ?? "" },
  });

  const passwordForm = useForm<PasswordForm>({
    resolver: zodResolver(passwordSchema),
  });

  useEffect(() => {
    if (profileData) {
      profileForm.reset({ name: profileData.name, email: profileData.email });
    }
  }, [profileData]); // eslint-disable-line react-hooks/exhaustive-deps

  const updateProfile = useMutation({
    mutationFn: (data: ProfileForm) => authApi.updateProfile(data),
    onSuccess: (res) => {
      const updated = res.data.data?.user!;
      setUser(updated);
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profil mis à jour");
    },
    onError: () => toast.error("Erreur lors de la mise à jour"),
  });

  const changePassword = useMutation({
    mutationFn: (data: PasswordForm) =>
      authApi.changePassword(data.currentPassword, data.newPassword),
    onSuccess: () => {
      toast.success("Mot de passe modifié");
      passwordForm.reset();
    },
    onError: () => toast.error("Mot de passe actuel incorrect"),
  });

  return (
    <div className="flex justify-center">
      <div className="w-full max-w-xl">

        {/* Carte profil */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 mb-6">
          <h1 className="text-lg font-bold text-gray-900">Mon compte</h1>
          <p className="text-sm text-gray-400 mb-6">{user?.name}</p>

          <form
            onSubmit={profileForm.handleSubmit((d) => updateProfile.mutate(d))}
            noValidate
            className="space-y-4"
          >
            <Input
              id="name"
              label="Nom"
              placeholder="Alice"
              error={profileForm.formState.errors.name?.message}
              {...profileForm.register("name")}
            />
            <Input
              id="email"
              type="email"
              label="Email"
              placeholder="alice@exemple.com"
              error={profileForm.formState.errors.email?.message}
              {...profileForm.register("email")}
            />
            <div className="pt-2">
              <Button
                type="submit"
                loading={updateProfile.isPending}
                className="!bg-gray-900 hover:!bg-gray-800 !text-white"
              >
                Modifier les informations
              </Button>
            </div>
          </form>
        </div>

        {/* Carte mot de passe */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          <h2 className="text-lg font-bold text-gray-900 mb-6">
            Changer le mot de passe
          </h2>
          <form
            onSubmit={passwordForm.handleSubmit((d) => changePassword.mutate(d))}
            noValidate
            className="space-y-4"
          >
            <Input
              id="currentPassword"
              type="password"
              label="Mot de passe actuel"
              placeholder="••••••••"
              autoComplete="current-password"
              error={passwordForm.formState.errors.currentPassword?.message}
              {...passwordForm.register("currentPassword")}
            />
            <Input
              id="newPassword"
              type="password"
              label="Nouveau mot de passe"
              placeholder="Ex: Abricot1!"
              autoComplete="new-password"
              error={passwordForm.formState.errors.newPassword?.message}
              {...passwordForm.register("newPassword")}
            />
            <Input
              id="confirmPassword"
              type="password"
              label="Confirmer le nouveau mot de passe"
              placeholder="••••••••"
              autoComplete="new-password"
              error={passwordForm.formState.errors.confirmPassword?.message}
              {...passwordForm.register("confirmPassword")}
            />
            <div className="pt-2">
              <Button
                type="submit"
                loading={changePassword.isPending}
                className="!bg-gray-900 hover:!bg-gray-800 !text-white"
              >
                Modifier le mot de passe
              </Button>
            </div>
          </form>
        </div>

      </div>
    </div>
  );
}

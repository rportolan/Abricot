"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { authApi } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Logo from "@/components/layout/Logo";

const schema = z.object({
  name: z.string().min(2, "Nom trop court (2 caractères min)"),
  email: z.string().email("Adresse e-mail invalide"),
  password: z
    .string()
    .regex(
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
      "8 car. min, avec majuscule, minuscule, chiffre et caractère spécial (@$!%*?&)"
    ),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: "Les mots de passe ne correspondent pas",
  path: ["confirmPassword"],
});

type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    try {
      const res = await authApi.register(data.name, data.email, data.password);
      const { token, user } = res.data.data!;
      setAuth(user, token);
      toast.success("Compte créé avec succès !");
      router.push("/dashboard");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Erreur lors de la création du compte";
      toast.error(message);
    }
  };

  return (
    <>
      {/* Logo — centré en haut */}
      <div className="flex justify-center">
        <Logo size="lg" />
      </div>

      {/* Formulaire — centré verticalement */}
      <div className="flex-1 flex flex-col items-center justify-center">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-black text-[#c85500] text-center mb-6">
            Créer un compte
          </h1>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            <Input
              id="name"
              type="text"
              label="Nom complet"
              placeholder="Alice Dupont"
              autoComplete="name"
              required
              error={errors.name?.message}
              {...register("name")}
            />
            <Input
              id="email"
              type="email"
              label="Email"
              placeholder="vous@exemple.com"
              autoComplete="email"
              required
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              id="password"
              type="password"
              label="Mot de passe"
              placeholder="Ex: Abricot1!"
              autoComplete="new-password"
              required
              error={errors.password?.message}
              {...register("password")}
            />
            <Input
              id="confirmPassword"
              type="password"
              label="Confirmer le mot de passe"
              placeholder="••••••••"
              autoComplete="new-password"
              required
              error={errors.confirmPassword?.message}
              {...register("confirmPassword")}
            />

            <Button
              type="submit"
              className="w-full !bg-gray-900 hover:!bg-gray-800 !text-white"
              loading={isSubmitting}
              size="lg"
            >
              Créer mon compte
            </Button>
          </form>
        </div>
      </div>

      {/* Lien connexion — bas */}
      <div className="text-center">
        <p className="text-sm text-gray-400">
          Déjà un compte ?{" "}
          <Link href="/login" className="text-[#c85500] font-semibold hover:underline">
            Se connecter
          </Link>
        </p>
      </div>
    </>
  );
}

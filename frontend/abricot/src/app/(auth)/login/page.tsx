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
  email: z.string().email("Adresse e-mail invalide"),
  password: z.string().min(1, "Mot de passe requis"),
});

type FormData = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const { setAuth } = useAuthStore();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    try {
      const res = await authApi.login(data.email, data.password);
      const { token, user } = res.data.data!;
      setAuth(user, token);
      toast.success(`Bienvenue, ${user.name} !`);
      router.push("/dashboard");
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Identifiants incorrects";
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
            Connexion
          </h1>

          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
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
              placeholder="••••••••"
              autoComplete="current-password"
              required
              error={errors.password?.message}
              {...register("password")}
            />

            <Button
              type="submit"
              className="w-full !bg-gray-900 hover:!bg-gray-800 !text-white"
              loading={isSubmitting}
              size="lg"
            >
              Se connecter
            </Button>

            <div className="text-center">
              <Link href="#" className="text-xs text-[#c85500] hover:underline">
                Mot de passe oublié ?
              </Link>
            </div>
          </form>
        </div>
      </div>

      {/* Lien inscription — bas */}
      <div className="text-center">
        <p className="text-sm text-gray-400">
          Pas encore de compte ?{" "}
          <Link href="/register" className="text-[#c85500] font-semibold hover:underline">
            Créer un compte
          </Link>
        </p>
      </div>
    </>
  );
}

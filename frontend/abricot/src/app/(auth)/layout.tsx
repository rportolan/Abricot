import Image from "next/image";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex">
      {/* Panneau gauche — formulaire */}
      <div className="w-full md:w-2/5 flex flex-col bg-white px-12 py-10 min-h-screen">
        {children}
      </div>

      {/* Panneau droit — photo */}
      <div className="hidden md:block md:w-3/5 relative">
        <Image
          src="/auth-bg.jpg"
          alt=""
          fill
          className="object-cover"
          priority
          aria-hidden="true"
        />
      </div>
    </div>
  );
}

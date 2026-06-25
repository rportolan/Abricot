import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center text-center px-4">
      <div className="text-8xl mb-6" aria-hidden="true">
        🍑
      </div>
      <h1 className="text-6xl font-black text-[#c85500] mb-2">404</h1>
      <h2 className="text-xl font-bold text-gray-900 mb-3">
        Page introuvable
      </h2>
      <p className="text-gray-500 text-sm mb-8 max-w-sm">
        Cette page n&apos;existe pas ou a été déplacée. Retournez au tableau de
        bord.
      </p>
      <Link
        href="/dashboard"
        className="px-6 py-3 bg-[#1a1a1a] text-white font-semibold rounded-xl hover:bg-[#333] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
      >
        Retour au tableau de bord
      </Link>
    </div>
  );
}

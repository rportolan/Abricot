import Image from "next/image";

export default function Footer() {
  return (
    <footer className="bg-white border-t border-gray-100 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <Image src="/logo-black.svg" alt="Abricot" width={80} height={11} />
        <p className="text-sm text-gray-400">Abricot 2025</p>
      </div>
    </footer>
  );
}

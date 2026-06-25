import Link from "next/link";
import Image from "next/image";

interface LogoProps {
  size?: "sm" | "md" | "lg";
}

const sizes = {
  sm: { width: 80,  height: 11 },
  md: { width: 120, height: 16 },
  lg: { width: 160, height: 21 },
};

export default function Logo({ size = "md" }: LogoProps) {
  const { width, height } = sizes[size];

  return (
    <Link
      href="/dashboard"
      aria-label="Abricot - Retour au tableau de bord"
      className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 rounded"
    >
      <Image
        src="/logo.svg"
        alt="Abricot"
        width={width}
        height={height}
        priority
      />
    </Link>
  );
}

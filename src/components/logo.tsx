import { Wallet } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ small = false, href = "/" }: { small?: boolean; href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 rounded-md font-bold tracking-tight">
      <span
        className={cn(
          "bg-primary text-primary-foreground flex items-center justify-center rounded-xl",
          small ? "size-6" : "size-8",
        )}
      >
        <Wallet className={small ? "size-3.5" : "size-4.5"} aria-hidden />
      </span>
      <span className={cn("text-foreground", small && "text-sm")}>Gestor de gastos</span>
    </Link>
  );
}

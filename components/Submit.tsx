"use client";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
export default function Submit({ children, className = "btn main", label, busy }: { children: ReactNode; className?: string; label?: string; busy?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} aria-label={label}>{pending && busy ? busy : children}</button>;
}

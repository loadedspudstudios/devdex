"use client";
import { cn } from "@/lib/utils";
import { useSound } from "@/components/providers";

type Kind = "round" | "pill" | "big";
type Color = "primary" | "danger" | "dark" | "accent";

const COLOR: Record<Color, string> = {
  primary: "bg-dex-button-primary text-white",
  danger: "bg-dex-button-danger text-white",
  dark: "bg-dex-bezel text-white",
  accent: "bg-dex-accent text-white",
};

const KIND: Record<Kind, string> = {
  round: "h-10 w-10 rounded-full",
  pill: "h-8 rounded-full px-4 text-xs font-semibold uppercase tracking-wide",
  big: "h-20 w-20 rounded-full text-xs font-bold uppercase",
};

export type DexButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "color"> & {
  kind?: Kind;
  color?: Color;
  pressed?: boolean;
  label: string;
};

/** Physical-looking button. Always a real <button> with an accessible label. */
export function DexButton({ kind = "round", color = "primary", pressed, label, className, children, onClick, ...props }: DexButtonProps) {
  const sound = useSound();
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      data-pressed={pressed ? "true" : undefined}
      className={cn(
        "dex-press inline-flex items-center justify-center gap-2 disabled:opacity-50",
        KIND[kind],
        COLOR[color],
        className,
      )}
      onClick={(e) => {
        sound("click");
        onClick?.(e);
      }}
      {...props}
    >
      {children}
    </button>
  );
}

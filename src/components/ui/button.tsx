"use client";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-semibold whitespace-nowrap disabled:pointer-events-none disabled:opacity-50 dex-press",
  {
    variants: {
      variant: {
        primary: "bg-dex-button-primary text-white",
        danger: "bg-dex-button-danger text-white",
        ghost: "bg-transparent shadow-none hover:bg-black/10 [box-shadow:none]",
        outline: "border border-current bg-transparent",
        dark: "bg-dex-bezel text-white",
      },
      size: { sm: "h-8 px-3", md: "h-10 px-4", icon: "h-9 w-9 p-0" },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants>;

export function Button({ className, variant, size, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

"use client";
import { AuthGate } from "@/components/device/AuthGate";
import { DexFrame } from "@/components/device/DexFrame";
import { Shortcuts } from "@/components/device/Shortcuts";
import { ThemeApplier } from "@/components/device/ThemeApplier";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <ThemeApplier />
      <Shortcuts />
      <DexFrame>{children}</DexFrame>
    </AuthGate>
  );
}

export function SpeakerGrille() {
  return (
    <div aria-hidden className="hidden grid-cols-4 gap-1.5 lg:grid">
      {Array.from({ length: 12 }).map((_, i) => (
        <span key={i} className="h-1.5 w-1.5 rounded-full bg-dex-casing-shade shadow-[inset_0_1px_1px_rgb(0_0_0/0.6)]" />
      ))}
    </div>
  );
}

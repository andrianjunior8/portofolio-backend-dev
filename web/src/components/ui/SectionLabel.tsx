export function SectionLabel({ index, title }: { index: string; title: string }) {
  return (
    <p className="font-mono text-xs tracking-[0.2em] text-subtle uppercase">
      <span className="text-accent">{"//"}</span> {index} — {title}
    </p>
  );
}

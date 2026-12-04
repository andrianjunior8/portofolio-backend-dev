const base =
  "inline-flex items-center justify-center gap-2 px-5 py-3 font-mono text-xs font-semibold tracking-[0.12em] uppercase transition-[transform,box-shadow,background-color,color,border-color] duration-200 disabled:pointer-events-none disabled:opacity-40";

const variants = {
  primary:
    "bg-accent text-bg shadow-[0_0_0_0_var(--color-fg)] hover:-translate-x-1 hover:-translate-y-1 hover:shadow-[4px_4px_0_0_var(--color-fg)] motion-reduce:hover:translate-x-0 motion-reduce:hover:translate-y-0",
  ghost: "border border-line text-fg hover:border-accent hover:text-accent",
};

/** Shared button styling for <button>, <a> and <Link>. */
export function buttonClass(variant: keyof typeof variants = "primary", extra = "") {
  return `${base} ${variants[variant]} ${extra}`;
}

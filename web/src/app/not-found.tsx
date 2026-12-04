import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[80dvh] max-w-[1400px] flex-col justify-center px-4 pt-24 md:px-8">
      <p className="font-mono text-sm text-subtle">
        <span className="text-warn">404</span> {"{"}&quot;error&quot;: {"{"}&quot;code&quot;: &quot;not_found&quot;{"}}"}
      </p>
      <h1 className="mt-6 font-display text-[clamp(4rem,16vw,14rem)] leading-[0.8] font-extrabold tracking-[-0.06em] uppercase">
        No route<span className="text-accent">.</span>
      </h1>
      <Link href="/" className={buttonClass("primary", "mt-10 self-start")}>
        ← Back home
      </Link>
    </div>
  );
}

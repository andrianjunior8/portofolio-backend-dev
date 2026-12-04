import Link from "next/link";
import { projects } from "@/content/projects";
import type { Project } from "@/content/types";
import { ArchitectureDiagram } from "@/components/ArchitectureDiagram";
import { MetricCounter } from "@/components/ui/MetricCounter";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";

export function Work() {
  return (
    <section id="work" className="mx-auto max-w-[1400px] scroll-mt-16 px-4 py-24 md:px-8 md:py-32">
      <SectionLabel index="02" title="Selected work" />
      <h2 className="mt-6 font-display text-[clamp(3rem,10vw,9rem)] leading-[0.85] font-extrabold tracking-[-0.05em] uppercase">
        Systems,
        <br />
        <span className="text-outline">not screenshots</span>
        <sup className="ml-2 align-top font-mono text-base max-md:hidden font-normal tracking-normal text-accent md:text-2xl">
          ({String(projects.length).padStart(2, "0")})
        </sup>
      </h2>
      <p className="mt-6 max-w-xl text-lg text-subtle">
        Backend work is invisible, so here are the request paths. Click any box in a diagram to see what it does.
      </p>

      <div className="mt-16 md:mt-24">
        {projects.map((p, i) => (
          <ProjectBlock key={p.slug} project={p} index={i + 1} />
        ))}
      </div>
    </section>
  );
}

function ProjectBlock({ project: p, index }: { project: Project; index: number }) {
  return (
    <article className="border-t border-line py-14 md:py-20">
      <div className="grid gap-10 md:grid-cols-12">
        <Reveal className="md:col-span-5">
          <div className="flex items-baseline gap-4">
            <span className="text-outline-accent font-display text-7xl leading-none font-extrabold md:text-8xl">
              {String(index).padStart(2, "0")}
            </span>
            <span className="font-mono text-[11px] tracking-[0.15em] text-subtle uppercase">
              {p.year} · {p.role}
            </span>
          </div>
          <h3 className="mt-4 font-display text-5xl font-extrabold tracking-[-0.04em] uppercase md:text-7xl">{p.title}</h3>
          <p className="mt-3 font-display text-xl font-medium md:text-2xl">{p.tagline}</p>
          <p className="mt-4 text-subtle">{p.summary}</p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {p.stack.map((s) => (
              <li key={s} className="border border-line px-2.5 py-1 font-mono text-[11px] text-subtle">
                {s}
              </li>
            ))}
          </ul>
          <Link
            href={`/work/${p.slug}`}
            className="group mt-8 inline-flex items-center gap-3 font-mono text-xs font-semibold tracking-[0.15em] uppercase"
          >
            <span className="border-b border-accent pb-1 group-hover:text-accent">Read the case study</span>
            <span className="text-accent transition-transform group-hover:translate-x-1.5">→</span>
          </Link>
        </Reveal>

        <Reveal delay={0.1} className="md:col-span-7">
          <dl className={`grid grid-cols-1 gap-px border border-line bg-line ${p.metrics.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
            {p.metrics.map((m) => (
              <div key={m.label} className="flex flex-col-reverse gap-2 bg-bg p-5">
                <dt className="font-mono text-[11px] leading-snug tracking-wide text-subtle uppercase">{m.label}</dt>
                <dd className="font-display text-5xl font-extrabold tracking-[-0.04em] text-accent md:text-6xl">
                  <MetricCounter metric={m} />
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>

      <Reveal delay={0.15} className="mt-10">
        <ArchitectureDiagram diagram={p.diagram} title={p.title} />
      </Reveal>
    </article>
  );
}

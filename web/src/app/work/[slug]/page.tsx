import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { getProject, projects } from "@/content/projects";
import type { Project } from "@/content/types";
import { ArchitectureDiagram } from "@/components/ArchitectureDiagram";
import { buttonClass } from "@/components/ui/button";
import { MetricCounter } from "@/components/ui/MetricCounter";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";

export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const project = getProject((await params).slug);
  if (!project) return {};
  return { title: project.title, description: `${project.tagline} ${project.summary}` };
}

// Every known slug is prerendered, so the only URLs that render on demand are
// unknown ones. Resolving params before anything streams lets those return a
// real 404 status instead of a soft 404 inside a Suspense boundary.
export const instant = false;

export default async function CaseStudyPage({ params }: PageProps<"/work/[slug]">) {
  const project = getProject((await params).slug);
  if (!project) notFound();

  return (
    <div className="mx-auto max-w-[1400px] px-4 pt-28 pb-24 md:px-8 md:pt-36">
      <Link
        href="/#work"
        className="font-mono text-xs tracking-[0.15em] text-subtle uppercase transition-colors hover:text-accent"
      >
        ← All work
      </Link>
      <CaseStudy project={project} />
    </div>
  );
}

function CaseStudy({ project }: { project: Project }) {
  const index = projects.indexOf(project);
  const next = projects[(index + 1) % projects.length];

  return (
    <article>
      <header className="mt-10">
        <p className="font-mono text-xs tracking-[0.2em] text-subtle uppercase">
          <span className="text-accent">case study {String(index + 1).padStart(2, "0")}</span> · {project.year} ·{" "}
          {project.role}
        </p>
        <h1
          className={`mt-4 font-display leading-[0.8] font-extrabold tracking-[-0.06em] uppercase ${
            // Long single words ("Middleware") would run off the screen at the default size.
            Math.max(...project.title.split(" ").map((w) => w.length)) > 7 ? "text-[clamp(2.75rem,11vw,11rem)]" : "text-[clamp(4rem,16vw,15rem)]"
          }`}
        >
          {project.title}
          <span className="text-accent">.</span>
        </h1>
        <p className="mt-8 max-w-3xl font-display text-2xl leading-tight font-semibold md:text-4xl">{project.tagline}</p>
        <p className="mt-4 max-w-2xl text-lg text-subtle">{project.summary}</p>
        <ul className="mt-6 flex flex-wrap gap-2">
          {project.stack.map((s) => (
            <li key={s} className="border border-line px-2.5 py-1 font-mono text-[11px] text-subtle">
              {s}
            </li>
          ))}
        </ul>
      </header>

      <dl className={`mt-14 grid gap-px border border-line bg-line ${project.metrics.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-3"}`}>
        {project.metrics.map((m) => (
          <div key={m.label} className="flex flex-col-reverse gap-2 bg-bg p-6 md:p-8">
            <dt className="font-mono text-[11px] tracking-wide text-subtle uppercase">{m.label}</dt>
            <dd className="font-display text-6xl font-extrabold tracking-[-0.04em] text-accent md:text-7xl">
              <MetricCounter metric={m} />
            </dd>
          </div>
        ))}
      </dl>

      <Chapter index="01" title="Problem">
        <p className="font-display text-2xl leading-snug font-medium md:text-3xl">{project.problem}</p>
      </Chapter>

      <Chapter index="02" title="Constraints">
        <ul className="flex flex-col gap-4">
          {project.constraints.map((c) => (
            <li key={c} className="flex gap-4 text-lg md:text-xl">
              <span aria-hidden className="font-mono text-accent">
                !
              </span>
              {c}
            </li>
          ))}
        </ul>
      </Chapter>

      <section className="mt-20 md:mt-28">
        <SectionLabel index="03" title="Architecture" />
        <div className="mt-8">
          <ArchitectureDiagram diagram={project.diagram} title={project.title} />
        </div>
      </section>

      <Chapter index="04" title="Key decisions & trade-offs">
        <ol className="grid gap-px border border-line bg-line md:grid-cols-3">
          {project.decisions.map((d, i, all) => (
            <li key={d.title} className={`bg-bg p-6 ${i === all.length - 1 ? lastRowSpan(all.length) : ""}`}>
              <span className="font-mono text-xs text-accent">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-3 font-display text-2xl font-bold tracking-tight">{d.title}</h3>
              <p className="mt-3 text-subtle">{d.body}</p>
            </li>
          ))}
        </ol>
      </Chapter>

      <Chapter index="05" title="Results">
        <ul className="flex flex-col gap-4">
          {project.results.map((r) => (
            <li key={r} className="flex gap-4 text-lg md:text-xl">
              <span aria-hidden className="text-accent">
                ✓
              </span>
              {r}
            </li>
          ))}
        </ul>
        {project.links?.repo && (
          <a href={project.links.repo} target="_blank" rel="noopener noreferrer" className={buttonClass("ghost", "mt-8")}>
            View the repo ↗
          </a>
        )}
      </Chapter>

      <Link
        href={`/work/${next.slug}`}
        className="group mt-24 block border-t border-line pt-10 md:mt-32"
      >
        <p className="font-mono text-xs tracking-[0.2em] text-subtle uppercase">next case study</p>
        <p className="mt-3 font-display text-[clamp(3rem,10vw,8rem)] leading-[0.85] font-extrabold tracking-[-0.05em] uppercase transition-colors group-hover:text-accent">
          {next.title} <span className="inline-block transition-transform group-hover:translate-x-3">→</span>
        </p>
      </Link>
    </article>
  );
}

/** In the 3-column decisions grid, stretch the last card so the final row has no empty cells. */
function lastRowSpan(count: number) {
  if (count % 3 === 2) return "md:col-span-2";
  if (count % 3 === 1) return "md:col-span-3";
  return "";
}

function Chapter({ index, title, children }: { index: string; title: string; children: ReactNode }) {
  return (
    <section className="mt-20 grid gap-8 md:mt-28 md:grid-cols-12">
      <div className="md:col-span-4">
        <SectionLabel index={index} title={title} />
      </div>
      <Reveal className="md:col-span-8">{children}</Reveal>
    </section>
  );
}

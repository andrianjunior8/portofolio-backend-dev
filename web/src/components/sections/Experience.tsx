import Image from "next/image";
import { experience } from "@/content/experience";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";

export function Experience() {
  return (
    <section id="experience" className="mx-auto max-w-[1400px] scroll-mt-16 px-4 py-24 md:px-8 md:py-32">
      <SectionLabel index="03" title="Experience" />
      <h2 className="mt-6 font-display text-[clamp(3rem,9vw,8rem)] leading-[0.85] font-extrabold tracking-[-0.05em] uppercase">
        Uptime<span className="text-outline"> so far</span>
      </h2>

      <ol className="mt-16 border-l border-line md:mt-20">
        {experience.map((job, i) => (
          <li key={`${job.company}-${job.period}`} className="relative pb-14 pl-6 last:pb-0 md:pl-10">
            <span
              aria-hidden
              className={`absolute top-2 -left-[5px] size-[9px] ${i === 0 ? "bg-accent" : "border border-subtle bg-bg"}`}
            />
            <Reveal className="grid gap-4 md:grid-cols-12 md:gap-8">
              <p className="font-mono text-sm tracking-wide text-accent md:col-span-3">{job.period}</p>
              <div className="md:col-span-4">
                {job.logo ? (
                  <span className="mb-4 block h-14">
                    <Image src={job.logo} alt={`${job.company} logo`} width={128} height={56} className="h-full w-auto max-w-40 object-contain" />
                  </span>
                ) : (
                  <span
                    aria-hidden
                    className="mb-4 flex size-14 items-center justify-center border border-line font-display text-xl font-extrabold tracking-tight text-fg"
                  >
                    {monogram(job.company)}
                  </span>
                )}
                <h3 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{job.role}</h3>
                <p className="mt-1 font-mono text-xs tracking-[0.15em] text-subtle uppercase">@ {job.company}</p>
                {job.client && (
                  <p className="mt-1 font-mono text-xs tracking-[0.15em] text-subtle uppercase">
                    <span className="text-accent">↳</span> client: {job.client}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-3 md:col-span-5">
                {(job.employment || job.location) && (
                  <p className="font-mono text-xs tracking-wide text-subtle">
                    {[job.employment, job.location].filter(Boolean).join(" · ")}
                  </p>
                )}
                {job.summary && <p className="text-lg">{job.summary}</p>}
                {job.highlights && job.highlights.length > 0 && (
                  <ul className="flex flex-col gap-2 text-subtle">
                    {job.highlights.map((h) => (
                      <li key={h} className="flex gap-3">
                        <span aria-hidden className="text-accent">
                          →
                        </span>
                        {h}
                      </li>
                    ))}
                  </ul>
                )}
                {job.skills && job.skills.length > 0 && (
                  <ul className="flex flex-wrap gap-2">
                    {job.skills.map((s) => (
                      <li key={s} className="border border-line px-2.5 py-1 font-mono text-[11px] text-subtle">
                        {s}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** "PT Lawencon International" -> "LI": first letters of the name, skipping the legal prefix. */
function monogram(company: string) {
  return company
    .replace(/^PT\s+/i, "")
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

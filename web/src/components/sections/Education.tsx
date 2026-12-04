import Image from "next/image";
import { education, volunteering } from "@/content/education";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";

export function Education() {
  return (
    <section id="education" className="mx-auto max-w-[1400px] scroll-mt-40 px-4 pb-24 md:px-8 md:pb-32">
      <SectionLabel index="04" title="Education" />
      <h2 className="mt-6 font-display text-[clamp(3rem,9vw,8rem)] leading-[0.85] font-extrabold tracking-[-0.05em] uppercase">
        Class<span className="text-outline"> of 2023</span>
      </h2>

      <ul className="mt-16 border-t border-line md:mt-20">
        {education.map((ed) => (
          <li key={`${ed.school}-${ed.period}`} className="border-b border-line py-10">
            <Reveal className="grid gap-4 md:grid-cols-12 md:gap-8">
              <p className="font-mono text-sm tracking-wide text-accent md:col-span-3">{ed.period}</p>
              <div className="md:col-span-4">
                {ed.logo && (
                  <span className="mb-4 block h-14">
                    <Image src={ed.logo} alt={`${ed.school} logo`} width={128} height={56} className="h-full w-auto max-w-40 object-contain" />
                  </span>
                )}
                <h3 className="font-display text-3xl font-bold tracking-tight md:text-4xl">{ed.school}</h3>
                {ed.campus && (
                  <p className="mt-1 font-mono text-xs tracking-[0.15em] text-subtle uppercase">{ed.campus}</p>
                )}
              </div>
              <div className="flex flex-col gap-3 md:col-span-5">
                <p className="text-lg">{ed.degree}</p>
                {ed.skills && ed.skills.length > 0 && (
                  <ul className="flex flex-wrap gap-2">
                    {ed.skills.map((s) => (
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
      </ul>

      <h3 className="mt-16 font-mono text-[11px] tracking-[0.2em] text-subtle uppercase">
        <span className="text-accent">+</span> Volunteering
      </h3>
      <ul className="mt-6 border-t border-line">
        {volunteering.map((v) => (
          <li key={`${v.role}-${v.period}`} className="border-b border-line py-6">
            <Reveal className="grid items-center gap-3 md:grid-cols-12 md:gap-8">
              <p className="font-mono text-sm tracking-wide text-accent md:col-span-3">{v.period}</p>
              <div className="flex items-center gap-4 md:col-span-4">
                {v.logo && (
                  <Image src={v.logo} alt={`${v.organization} logo`} width={74} height={20} className="h-5 w-auto shrink-0" />
                )}
                <p className="font-mono text-xs tracking-[0.15em] text-subtle uppercase">{v.organization}</p>
              </div>
              <div className="md:col-span-5">
                <p className="text-lg">{v.role}</p>
                <p className="mt-1 font-mono text-[11px] text-subtle">{v.cause}</p>
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}

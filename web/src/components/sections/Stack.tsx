import { stack } from "@/content/stack";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";

export function Stack() {
  return (
    <section id="stack" className="mx-auto max-w-[1400px] px-4 py-24 md:px-8 md:py-32">
      <div className="grid gap-12 md:grid-cols-12">
        <div className="md:col-span-4">
          <SectionLabel index="06" title="Stack" />
          <p className="mt-8 font-display text-[clamp(6rem,16vw,14rem)] leading-[0.8] font-extrabold tracking-[-0.07em] text-accent">
            Go
          </p>
          <p className="mt-4 max-w-xs text-subtle">
            My default for anything that has to be fast, concurrent and boring to operate. The rest is picked per job.
          </p>
        </div>
        <div className="grid gap-px self-start border border-line bg-line sm:grid-cols-2 md:col-span-8">
          {stack.map((group, i) => (
            <Reveal key={group.name} delay={i * 0.06} className="bg-bg p-6 md:p-8">
              <h3 className="font-mono text-[11px] tracking-[0.2em] text-subtle uppercase">
                <span className="text-accent">{String(i + 1).padStart(2, "0")}</span> {group.name}
              </h3>
              <ul className="mt-5 flex flex-col gap-1">
                {group.items.map((item) => (
                  <li
                    key={item.name}
                    className={`font-display text-2xl font-semibold tracking-tight transition-transform hover:translate-x-2 motion-reduce:hover:translate-x-0 md:text-3xl ${
                      item.primary ? "text-fg" : "text-subtle hover:text-fg"
                    }`}
                  >
                    {item.name}
                    {item.primary && <span className="ml-2 align-middle text-base text-accent">✦</span>}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

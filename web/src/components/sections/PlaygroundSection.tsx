import { Playground } from "@/components/playground/Playground";
import { SectionLabel } from "@/components/ui/SectionLabel";

export function PlaygroundSection() {
  return (
    <section id="playground" className="scroll-mt-16 border-y border-line bg-surface/40">
      <div className="mx-auto max-w-[1400px] px-4 py-24 md:px-8 md:py-32">
        <SectionLabel index="03" title="Live playground" />
        <div className="mt-6 grid gap-8 md:grid-cols-12 md:items-end">
          <h2 className="font-display text-[clamp(3rem,9vw,8rem)] leading-[0.85] font-extrabold tracking-[-0.05em] uppercase md:col-span-12">
            Don&apos;t take
            <br />
            my word for it<span className="text-accent">.</span>
          </h2>
          <p className="max-w-xl text-lg text-subtle md:col-span-6 md:col-start-7">
            Three endpoints from a small Go service, standard library only, that I wrote for this site. Every response
            below is real: status codes, headers and all.
          </p>
        </div>
        <div className="mt-14">
          <Playground />
        </div>
      </div>
    </section>
  );
}

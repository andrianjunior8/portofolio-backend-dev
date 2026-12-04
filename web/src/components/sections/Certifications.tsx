import Image from "next/image";
import { certifications } from "@/content/certifications";
import { ImageLightbox } from "@/components/ui/ImageLightbox";
import { Reveal } from "@/components/ui/Reveal";
import { SectionLabel } from "@/components/ui/SectionLabel";

export function Certifications() {
  return (
    <section id="certifications" className="scroll-mt-16 border-y border-line bg-surface/40">
      <div className="mx-auto max-w-[1400px] px-4 py-24 md:px-8 md:py-32">
        <SectionLabel index="05" title="Licenses & certifications" />
        <h2 className="mt-6 font-display text-[clamp(3rem,9vw,8rem)] leading-[0.85] font-extrabold tracking-[-0.05em] uppercase">
          Paper<span className="text-outline"> trail</span>
        </h2>

        <ul className="mt-16 grid gap-px border border-line bg-line md:mt-20 md:grid-cols-2 xl:grid-cols-4">
          {certifications.map((cert, i) => {
            const [main, ...photos] = cert.images;
            return (
              <li key={cert.title} className="bg-bg">
                <Reveal delay={i * 0.06} className="flex h-full flex-col">
                  <ImageLightbox
                    images={cert.images}
                    index={0}
                    className="group relative block aspect-[4/3] w-full overflow-hidden border-b border-line bg-white"
                  >
                    <Image
                      src={main.src}
                      alt={main.alt}
                      fill
                      sizes="(min-width: 1280px) 25vw, (min-width: 768px) 50vw, 100vw"
                      className="object-contain p-3 transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                    />
                    {/* Event photos live in the preview, so every card keeps the same height. */}
                    {photos.length > 0 && (
                      <span className="absolute right-3 bottom-3 bg-bg px-2.5 py-1 font-mono text-[11px] tracking-wide text-fg uppercase">
                        +{photos.length} photos
                      </span>
                    )}
                  </ImageLightbox>

                  <div className="flex flex-1 flex-col gap-3 p-6 md:p-8">
                    <ul className="mb-1 flex items-center gap-5">
                      {cert.logos.map((l) => (
                        <li key={l.src} className="h-10">
                          <Image src={l.src} alt={`${l.name} logo`} width={80} height={40} className="h-full w-auto max-w-32 object-contain" />
                        </li>
                      ))}
                    </ul>
                    <p className="font-mono text-xs tracking-wide text-accent">Issued {cert.issued}</p>
                    <h3 className="font-display text-2xl font-bold tracking-tight md:text-3xl">{cert.title}</h3>
                    <p className="font-mono text-xs tracking-[0.15em] text-subtle uppercase">{cert.issuer}</p>
                    {cert.credentialId && (
                      <p className="mt-auto pt-4 font-mono text-[11px] text-subtle">
                        Credential ID <span className="text-fg">{cert.credentialId}</span>
                      </p>
                    )}
                    {cert.verifyUrl && (
                      <a
                        href={cert.verifyUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="self-start font-mono text-xs tracking-[0.15em] text-fg uppercase underline decoration-accent underline-offset-4 hover:text-accent"
                      >
                        Verify →
                      </a>
                    )}
                  </div>
                </Reveal>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

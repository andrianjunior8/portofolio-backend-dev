"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

export type LightboxImage = {
  src: string;
  alt: string;
  width: number;
  height: number;
};

/**
 * A thumbnail that opens its image group in an in-page preview (native <dialog>,
 * so Esc, focus and the backdrop come for free). Arrow keys page through the group.
 */
export function ImageLightbox({
  images,
  index,
  className = "",
  children,
}: {
  images: LightboxImage[];
  index: number;
  className?: string;
  children: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [current, setCurrent] = useState(index);
  const many = images.length > 1;

  const open = () => {
    setCurrent(index);
    dialogRef.current?.showModal();
  };
  const close = () => dialogRef.current?.close();
  const step = useCallback(
    (d: number) => setCurrent((c) => (c + d + images.length) % images.length),
    [images.length],
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !many) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    dialog.addEventListener("keydown", onKey);
    return () => dialog.removeEventListener("keydown", onKey);
  }, [many, step]);

  const img = images[current];

  return (
    <>
      <button type="button" onClick={open} className={`cursor-zoom-in ${className}`} aria-label={`Preview: ${images[index].alt}`}>
        {children}
      </button>

      <dialog
        ref={dialogRef}
        onClick={(e) => e.target === e.currentTarget && close()}
        aria-label={img.alt}
        className="m-auto max-h-none max-w-none bg-transparent p-0 backdrop:bg-black/85 backdrop:backdrop-blur-sm"
      >
        <div className="relative flex flex-col items-center gap-4 p-4">
          <Image
            src={img.src}
            alt={img.alt}
            width={img.width}
            height={img.height}
            sizes="90vw"
            className="h-auto max-h-[80vh] w-auto max-w-[90vw] object-contain"
          />
          <div className="flex items-center gap-4 font-mono text-xs tracking-[0.15em] text-white uppercase">
            {many && (
              <button type="button" onClick={() => step(-1)} className="border border-white/30 px-3 py-1.5 hover:border-accent hover:text-accent" aria-label="Previous image">
                ←
              </button>
            )}
            <span className="max-w-[60vw] truncate">
              {many && `${current + 1} / ${images.length} · `}
              {img.alt}
            </span>
            {many && (
              <button type="button" onClick={() => step(1)} className="border border-white/30 px-3 py-1.5 hover:border-accent hover:text-accent" aria-label="Next image">
                →
              </button>
            )}
            <button type="button" onClick={close} className="border border-white/30 px-3 py-1.5 hover:border-accent hover:text-accent" aria-label="Close preview">
              ✕
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

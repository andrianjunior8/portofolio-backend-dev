"use client";

import Image from "next/image";
import { useRef } from "react";
import { buttonClass } from "./button";

// Pages are rendered from an A4 PDF, so every page shares this aspect ratio.
const PAGE_WIDTH = 1189;
const PAGE_HEIGHT = 1683;

/**
 * Opens the CV in an in-page reader (native <dialog>: Esc, focus and backdrop
 * for free). Pages are images rather than an embedded PDF, because mobile
 * browsers render PDFs in an iframe blank or as the first page only.
 */
type CvPreviewProps = {
  pages: string[];
  pdf: string;
  fileName: string;
  ownerName: string;
};

export function CvPreview({ pages, pdf, fileName, ownerName }: CvPreviewProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const close = () => dialogRef.current?.close();

  return (
    <>
      <button type="button" onClick={() => dialogRef.current?.showModal()} className={buttonClass("ghost")}>
        Preview CV ◱
      </button>

      <dialog
        ref={dialogRef}
        onClick={(e) => e.target === e.currentTarget && close()}
        aria-label={`CV of ${ownerName}`}
        className="m-auto h-dvh max-h-none w-full max-w-none bg-transparent p-0 backdrop:bg-black/85 backdrop:backdrop-blur-sm md:h-[94dvh] md:max-w-4xl"
      >
        <div className="flex h-full flex-col border border-line bg-bg">
          <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
            <span className="font-mono text-xs tracking-[0.15em] text-subtle uppercase">
              cv · {pages.length} pages
            </span>
            <div className="flex gap-2">
              <a href={pdf} download={fileName} className={buttonClass("primary")}>
                Download ↓
              </a>
              <button type="button" onClick={close} className={buttonClass("ghost")} aria-label="Close CV preview">
                ✕
              </button>
            </div>
          </div>

          <div className="flex flex-1 flex-col items-center gap-4 overflow-y-auto overscroll-contain bg-surface p-3 md:p-6">
            {pages.map((src, i) => (
              <Image
                key={src}
                src={src}
                alt={`CV page ${i + 1} of ${pages.length}`}
                width={PAGE_WIDTH}
                height={PAGE_HEIGHT}
                sizes="(min-width: 896px) 832px, 100vw"
                className="h-auto w-full max-w-[832px] bg-white shadow-2xl"
              />
            ))}
          </div>
        </div>
      </dialog>
    </>
  );
}

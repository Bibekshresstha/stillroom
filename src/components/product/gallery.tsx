"use client";

import Image from "next/image";
import { useCallback, useRef, useState, ViewTransition, type KeyboardEvent } from "react";
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon, ExpandIcon } from "@/components/ui/icons";
import { iconButton } from "@/components/ui/styles";
import type { ShopImage } from "@/lib/shopify/types";

/**
 * Product gallery: a cropped main image with thumbnails, and a full-screen
 * <dialog> lightbox that shows the whole uncropped photograph.
 */
export function Gallery({ images, title, handle }: { images: ShopImage[]; title: string; handle: string }) {
  const [index, setIndex] = useState(0);
  const lightbox = useRef<HTMLDialogElement>(null);
  const count = images.length;
  const current = images[index] ?? images[0];

  const step = useCallback((delta: number) => setIndex((i) => (i + delta + count) % count), [count]);

  function onLightboxKey(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      step(1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      step(-1);
    }
  }

  if (!current) {
    return <div className="aspect-[4/5] bg-paper-deep" />;
  }

  return (
    <div className="flex flex-col gap-4 lg:flex-row-reverse lg:items-start">
      <div className="relative flex-1">
        {/* Same name as the product card photo: React morphs one into the other. */}
        <ViewTransition name={`product-${handle}`} share="morph" default="none">
          <button
            type="button"
            onClick={() => lightbox.current?.showModal()}
            className="group relative block aspect-[4/5] w-full cursor-zoom-in overflow-hidden bg-paper-deep"
            aria-label={`Enlarge image ${index + 1} of ${count}: ${current.alt}`}
            aria-haspopup="dialog"
            data-fly-source
          >
            <Image
              key={current.url}
              src={current.url}
              alt={current.alt}
              fill
              preload={index === 0}
              fetchPriority={index === 0 ? "high" : undefined}
              sizes="(min-width: 1440px) 760px, (min-width: 1024px) 52vw, 100vw"
              className="object-cover"
            />
            <span className="absolute right-3 bottom-3 inline-flex size-10 items-center justify-center rounded-full bg-paper/90 text-ink opacity-90 transition-opacity duration-200 group-hover:opacity-100">
              <ExpandIcon size={18} />
            </span>
          </button>
        </ViewTransition>
      </div>

      {count > 1 ? (
        <ul className="flex gap-3 lg:w-20 lg:flex-col" aria-label="Product images">
          {images.map((image, i) => (
            <li key={image.url} className="w-[4.5rem] lg:w-full">
              <button
                type="button"
                onClick={() => setIndex(i)}
                aria-label={`Show image ${i + 1} of ${count}`}
                aria-current={i === index ? "true" : undefined}
                className="relative block aspect-[3/4] w-full overflow-hidden bg-paper-deep opacity-70 ring-offset-2 ring-offset-paper transition-opacity duration-200 hover:opacity-100 aria-[current=true]:opacity-100 aria-[current=true]:ring-1 aria-[current=true]:ring-ink"
              >
                <Image src={image.url} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      <dialog
        ref={lightbox}
        aria-label={`${title} images`}
        onKeyDown={onLightboxKey}
        onClick={(event) => {
          if (event.target === event.currentTarget) lightbox.current?.close();
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-paper p-0"
        data-lenis-prevent
        data-testid="lightbox"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-4 py-2 md:px-6">
            <p className="text-sm text-ink-soft tabular" aria-live="polite">
              {index + 1} / {count}
            </p>
            <button
              type="button"
              onClick={() => lightbox.current?.close()}
              className={iconButton}
              aria-label="Close images"
              autoFocus
            >
              <CloseIcon />
            </button>
          </div>
          <div className="relative flex-1">
            <Image src={current.url} alt={current.alt} fill sizes="100vw" className="object-contain" />
          </div>
          {count > 1 ? (
            <div className="flex items-center justify-center gap-4 py-4">
              <button
                type="button"
                onClick={() => step(-1)}
                className={`${iconButton} border border-stone`}
                aria-label="Previous image"
              >
                <ChevronLeftIcon />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                className={`${iconButton} border border-stone`}
                aria-label="Next image"
              >
                <ChevronRightIcon />
              </button>
            </div>
          ) : null}
        </div>
      </dialog>
    </div>
  );
}

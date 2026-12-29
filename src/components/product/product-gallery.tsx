"use client";

import { useState } from "react";
import { StoreImage } from "@/components/store/store-image";

export function ProductGallery({ images, name }: { images: string[]; name: string }) {
  const [index, setIndex] = useState(0);
  const current = images[index] ?? null;

  return (
    <div className="space-y-4">
      <div className="rounded-card bg-petal relative aspect-square overflow-hidden">
        {current ? (
          <StoreImage
            src={current}
            alt={`${name}, photo ${index + 1} of ${images.length}`}
            sizes="(min-width: 1024px) 50vw, 100vw"
            priority
          />
        ) : null}
      </div>
      {images.length > 1 ? (
        <ul className="grid grid-cols-5 gap-3">
          {images.map((src, position) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setIndex(position)}
                aria-label={`Show photo ${position + 1}`}
                aria-pressed={position === index}
                className={`rounded-control bg-petal relative block aspect-square w-full overflow-hidden border-2 ${
                  position === index ? "border-primary" : "border-transparent"
                }`}
              >
                <StoreImage src={src} alt="" sizes="120px" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

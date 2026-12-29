"use client";

import { useState } from "react";
import { tickerItems } from "@/content/site";

/** Scrolling strip of shop facts. It can be paused, and stays still for reduced motion. */
export function Ticker() {
  const [paused, setPaused] = useState(false);
  return (
    <section aria-label="Good to know" className="bg-primary relative overflow-hidden text-white">
      <div className="ticker flex w-max" data-paused={paused}>
        {[0, 1].map((half) => (
          <div key={half} className="flex" aria-hidden={half === 1}>
            {[0, 1].map((copy) => (
              <ul key={copy} className="flex shrink-0" aria-hidden={copy === 1}>
                {tickerItems.map((item) => (
                  <li
                    key={item}
                    className="flex items-center py-5 text-base font-medium tracking-[0.1em] whitespace-nowrap uppercase lg:text-lg"
                  >
                    {item}
                    <span aria-hidden="true" className="mx-9">
                      ✦
                    </span>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setPaused((value) => !value)}
        aria-label={paused ? "Play the scrolling strip" : "Pause the scrolling strip"}
        className="bg-primary absolute inset-y-0 right-0 grid w-12 cursor-pointer place-items-center focus-visible:outline-white motion-reduce:hidden"
      >
        <svg aria-hidden="true" viewBox="0 0 12 12" className="size-3.5" fill="currentColor">
          <path d={paused ? "M2 1v10l9-5z" : "M2 1h3v10H2zM7 1h3v10H7z"} />
        </svg>
      </button>
    </section>
  );
}

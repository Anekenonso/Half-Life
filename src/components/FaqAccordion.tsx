"use client";
import { useState } from "react";

export function FaqAccordion({ items }: { items: { q: string; a: string }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="faq">
      {items.map((it, i) => (
        <div key={i} className="faq__item">
          <button
            type="button"
            className="faq__summary"
            onClick={() => setOpen(open === i ? null : i)}
            aria-expanded={open === i}
          >
            <h3>{it.q}</h3>
            <svg className={`faq__chev ${open === i ? "is-open" : ""}`} viewBox="0 0 20 20" aria-hidden="true">
              <path d="M5 7l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          {open === i && <div className="faq__answer">{it.a}</div>}
        </div>
      ))}
    </div>
  );
}
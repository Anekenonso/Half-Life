'use client';

import { useEffect, useRef } from 'react';

const WORDS = ['Tokens', 'die.', 'Data', 'decides', 'which', 'survive.'];

export function TaglineReveal() {
  const ref = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const words = Array.from(el.querySelectorAll<HTMLElement>('.tagline__word'));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
          }
        }
      },
      { threshold: 0 }
    );
    words.forEach((word) => observer.observe(word));
    return () => observer.disconnect();
  }, []);

  return (
    <section className="tagline" aria-label="Tagline">
      <div className="wrap">
        <p className="t-h2 tagline__text" ref={ref}>
          {WORDS.map((word, index) => (
            <span key={index} className="tagline__word">
              {word}{' '}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}

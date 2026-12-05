'use client';

import { useEffect } from 'react';

function setLandingStylesDisabled(disabled: boolean) {
  const nodes = document.querySelectorAll<HTMLLinkElement | HTMLStyleElement>(
    'link[rel="stylesheet"][href*="/assets/"], style[data-hl-landing-style]'
  );
  for (const node of nodes) {
    node.disabled = disabled;
  }
}

export function LandingRuntime() {
  useEffect(() => {
    setLandingStylesDisabled(false);

    const scripts = [
      '/assets/system.js',
      '/assets/motion/motion.js',
      '/assets/layout/layout.js',
      '/assets/diagrams/mount.js',
    ];
    const added: HTMLScriptElement[] = [];

    for (const src of scripts) {
      if (document.querySelector(`script[data-hl-runtime="${src}"]`)) continue;
      const el = document.createElement('script');
      el.type = 'module';
      el.src = src;
      el.setAttribute('data-hl-runtime', src);
      document.body.appendChild(el);
      added.push(el);
    }

    // Scroll-spy for landing navigation links
    const navLinks = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('.nav__links a.nav__link[href^="#"]')
    );
    const sections = navLinks
      .map((link) => {
        const id = link.getAttribute('href')?.slice(1);
        return id ? document.getElementById(id) : null;
      })
      .filter((el): el is HTMLElement => el !== null);

    let observer: IntersectionObserver | null = null;
    if (sections.length > 0 && 'IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((e) => e.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
          if (visible.length === 0) return;
          const activeId = visible[0].target.id;
          for (const link of navLinks) {
            if (link.getAttribute('href') === `#${activeId}`) {
              link.setAttribute('aria-current', 'location');
            } else {
              link.removeAttribute('aria-current');
            }
          }
        },
        { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.4] }
      );
      for (const sec of sections) observer.observe(sec);
    }

    return () => {
      observer?.disconnect();
      setLandingStylesDisabled(true);
      document.documentElement.classList.remove('m-enter', 'm-enter-done', 'mo-js', 'mo-safe');
      for (const el of added) {
        el.remove();
      }
    };
  }, []);

  return null;
}

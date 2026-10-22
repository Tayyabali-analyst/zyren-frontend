"use client";

import { useEffect } from "react";

export default function MotionObserver() {
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    const observeAnimations = (root: ParentNode) => {
      root.querySelectorAll<HTMLElement>("[data-animate]").forEach((element) => observer.observe(element));
    };
    observeAnimations(document);
    const mutations = new MutationObserver(() => observeAnimations(document));
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      mutations.disconnect();
    };
  }, []);

  return null;
}

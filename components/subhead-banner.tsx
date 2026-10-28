"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export function SubheadBanner() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="w-full bg-white border-b border-line">
      <div
        className={[
          "mx-auto flex w-full max-w-7xl justify-start px-4 transition-all duration-300 ease-out sm:px-6 lg:px-8",
          scrolled ? "py-1" : "py-2",
        ].join(" ")}
      >
        <div
          className={[
            "relative transition-all duration-300 ease-out",
            scrolled
              ? "h-[32px] w-[220px] sm:h-[36px] sm:w-[260px] lg:h-[40px] lg:w-[300px]"
              : "h-[48px] w-full max-w-[1200px] sm:h-[60px] lg:h-[72px]",
          ].join(" ")}
        >
          <Image
            src="/images/subhead.png"
            alt="Subhead"
            fill
            className="object-contain object-left"
            sizes={scrolled ? "300px" : "1200px"}
            priority
          />
        </div>
      </div>
    </div>
  );
}

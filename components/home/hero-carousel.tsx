"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const IMAGES = [
  "/images/pexels-gwejeofafrica-38223531.jpg",
  "/images/pexels-kaybee-photography-664870201-33686925.jpg",
  "/images/pexels-kaybee-photography-664870201-33687032.jpg",
  "/images/pexels-md-photography-2150970498-32532622.jpg",
  "/images/pexels-topeasokere-5789323.jpg",
];

export function HeroCarousel({ isHomepage = false }: { isHomepage?: boolean } = {}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % IMAGES.length);
    }, 3000);
    return () => clearInterval(id);
  }, []);

  // Homepage hero: full-bleed with object-cover, bottom gradient fallback
  // PageIntroHero (other pages): main behavior (object-top, right gradient)
  const overlayGradient = isHomepage
    ? "bg-gradient-to-b from-midnight/80 via-midnight/70 to-midnight/40"
    : "bg-gradient-to-r from-midnight/90 via-midnight/70 to-midnight/40";

  const imgClass = isHomepage ? "object-cover object-center" : "object-cover object-top md:object-center";

  return (
    <div className="relative overflow-hidden min-h-[500px]">
      {IMAGES.map((src, i) => (
        <Image
          key={src}
          src={src}
          alt="Nigerian community"
          fill
          priority={i === 0}
          className={imgClass}
          sizes="100vw"
        />
      ))}
      <div className={overlayGradient} />
    </div>
  );
}
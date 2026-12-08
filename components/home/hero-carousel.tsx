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

  const overlayGradient = isHomepage
    ? "bg-gradient-to-b from-midnight/80 via-midnight/70 to-midnight/40"
    : "bg-gradient-to-r from-midnight/90 via-midnight/70 to-midnight/40";

  const imgClass = isHomepage
    ? "object-cover object-center"
    : "object-cover object-top md:object-center";

  return (
    <div className="absolute inset-0 overflow-hidden bg-midnight" aria-hidden="true">
      {IMAGES.map((src, i) => (
        <Image
          key={src}
          src={src}
          alt=""
          fill
          priority={i === 0}
          sizes="100vw"
          className={`${imgClass} transition-opacity duration-1000 ${
            i === index ? "opacity-100" : "opacity-0"
          }`}
        />
      ))}
      <div className={`absolute inset-0 ${overlayGradient}`} />
    </div>
  );
}

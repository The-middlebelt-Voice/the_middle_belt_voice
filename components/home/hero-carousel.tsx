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

export function HeroCarousel() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setIndex((prev) => (prev + 1) % IMAGES.length);
    }, 3000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="absolute inset-0">
      {IMAGES.map((src, i) => (
        <Image
          key={src}
          src={src}
          alt="Nigerian community"
          fill
          priority={i === 0}
          className={`object-cover object-top md:object-center transition-opacity duration-1000 ${i === index ? "opacity-100" : "opacity-0"}`}
          sizes="100vw"
        />
      ))}
      <div className="absolute inset-0 bg-gradient-to-r from-midnight/90 via-midnight/70 to-midnight/40" />
    </div>
  );
}

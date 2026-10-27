import Image from "next/image";

const IMAGES = [
  "/images/pexels-gwejeofafrica-38223531.jpg",
  "/images/pexels-kaybee-photography-664870201-33686925.jpg",
  "/images/pexels-kaybee-photography-664870201-33687032.jpg",
  "/images/pexels-md-photography-2150970498-32532622.jpg",
  "/images/pexels-topeasokere-5789323.jpg",
];

export function PageHeroImage({ index = 0 }: { index?: number }) {
  const src = IMAGES[index % IMAGES.length];
  return (
    <div className="relative h-48 w-full overflow-hidden sm:h-64 lg:h-72">
      <Image src={src} alt="Page hero" fill className="object-cover object-center" sizes="100vw" />
      <div className="absolute inset-0 bg-gradient-to-t from-midnight/70 via-midnight/40 to-transparent" />
    </div>
  );
}

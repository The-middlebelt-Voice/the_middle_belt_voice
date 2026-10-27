import Image from "next/image";

export function SubheadBanner() {
  return (
    <div className="w-full bg-white">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative h-[80px] w-full sm:h-[100px] lg:h-[120px]">
          <Image
            src="/images/subhead.png"
            alt="Subhead"
            fill
            className="object-contain object-left"
            sizes="(max-width: 768px) 100vw, 1280px"
            priority
          />
        </div>
      </div>
    </div>
  );
}

import Image from "next/image";

export function SubheadBanner() {
  return (
    <div className="w-full bg-white">
      <div className="mx-auto flex w-full max-w-7xl justify-center px-4 sm:px-6 lg:px-8">
        <div className="relative h-[48px] w-full max-w-[1200px] sm:h-[60px] lg:h-[72px]">
          <Image
            src="/images/subhead.png"
            alt="Subhead"
            fill
            className="object-contain object-center"
            sizes="1100px"
            priority
          />
        </div>
      </div>
    </div>
  );
}

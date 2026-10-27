import Image from "next/image";

export function SubheadBanner() {
  return (
    <div className="w-full bg-white">
      <div className="mx-auto flex w-full max-w-7xl justify-center px-4 sm:px-6 lg:px-8">
        <div className="relative h-[40px] w-full max-w-[1100px] sm:h-[50px] lg:h-[60px]">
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

import Image from "next/image";
import Link from "next/link";
import { shopHref } from "./landingDestinations";

const shopImageSrc = "/images/landing/tienda.webp";

const cardClass = [
  "landing-glass-capsule hero-shop-card relative grid aspect-square w-[min(100%,58vw,15rem)]",
  "grid-rows-[minmax(0,1fr)_auto] gap-3 rounded-2xl p-4 text-center font-semibold text-white",
  "transition-colors duration-200 motion-reduce:transition-none lg:w-72",
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-200",
].join(" ");

export default function HeroContent() {
  const cardContents = (
    <>
      <span>
        {shopImageSrc && (
          <Image
            src={shopImageSrc}
            alt=""
            fill
            sizes="(min-width: 1024px) 256px, 58vw"
            className="object-contain"
          />
        )}
      </span>
      <span className="text-xl">Ir a tienda</span>
    </>
  );

  return (
    <div className="relative z-20 mx-auto grid min-h-svh max-w-[90rem] items-start px-5 pb-10 pt-24 sm:px-8 lg:grid-cols-2 lg:items-center lg:px-16 lg:py-28">
      <div className="flex min-w-0 flex-col items-center text-center lg:items-start lg:text-left">
        <h1 className="text-[clamp(2.75rem,6vw,5rem)] leading-[0.95] font-semibold tracking-tight text-white drop-shadow-[0_2px_6px_rgb(3_15_26_/_55%)]">
          Mundo Abierto
        </h1>
        <p className="mt-4 max-w-sm text-base leading-relaxed text-slate-100 drop-shadow-[0_1px_3px_rgb(3_15_26_/_80%)] lg:text-lg">
          Explorá prendas inspiradas en el encuentro entre naturaleza y tecnología.
        </p>
        <div className="mt-6 flex w-full justify-center lg:justify-start">
          {shopHref === null ? (
            <span
              role="link"
              aria-disabled="true"
              tabIndex={0}
              className={`${cardClass} cursor-pointer`}
            >
              {cardContents}
            </span>
          ) : (
            <Link href={shopHref} className={cardClass}>
              {cardContents}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

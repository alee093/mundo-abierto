import Link from "next/link";
import { shopHref } from "./landingDestinations";

const destinations: { label: string; href: string | null }[] = [
  { label: "Tienda", href: shopHref },
  { label: "Portfolio", href: null },
  { label: "Contacto", href: null },
];

const capsule = [
  "landing-glass-capsule",
  "relative inline-flex min-h-12 items-center justify-center",
  "w-[88px] whitespace-nowrap rounded-3xl px-2 text-md font-medium text-white md:w-28",
  "transition-colors duration-200 motion-reduce:transition-none",
  "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-200",
].join(" ");

export default function LandingHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-20 px-3 pt-4 md:pt-7">
      <nav aria-label="Navegación principal">
        <ul className="mx-auto flex w-fit flex-nowrap items-center gap-1.5 md:gap-8">
          {destinations.map(({ label, href }) => (
            <li key={label}>
              {href === null ? (
                <span
                  role="link"
                  aria-disabled="true"
                  tabIndex={0}
                  className={`${capsule} cursor-pointer`}
                >
                  {label}
                </span>
              ) : (
                <Link href={href} className={capsule}>
                  {label}
                </Link>
              )}
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

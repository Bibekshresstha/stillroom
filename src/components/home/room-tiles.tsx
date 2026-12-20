import Image from "next/image";
import Link from "next/link";
import type { ShopImage } from "@/lib/shopify/types";

export type RoomTile = { handle: string; name: string; count: number; image: ShopImage | null };

export function RoomTiles({ rooms }: { rooms: RoomTile[] }) {
  return (
    <section className="shell mt-24 md:mt-36" aria-labelledby="rooms-title">
      <div className="grid gap-10 md:grid-cols-12 md:gap-x-10">
        <div className="md:col-span-3">
          <h2 id="rooms-title" className="font-display text-headline">
            Shop by room
          </h2>
          <p className="mt-4 max-w-[30ch] text-ink-soft">Each room is planned as a set, so pieces sit well together.</p>
        </div>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:col-span-9 lg:grid-cols-4" data-motion="rooms">
          {rooms.map((room, index) => (
            // Every other tile drops on wide screens: an editorial stagger, not a uniform grid.
            <li key={room.handle} className={index % 2 === 1 ? "lg:mt-20" : undefined} data-room-tile>
              <Link href={`/collections/${room.handle}`} className="group block">
                {/* frame: clip reveal. parallax: taller plane moved on scroll. depth: follows the pointer. */}
                <span className="relative block aspect-[3/4] overflow-hidden bg-paper-deep" data-room-frame>
                  <span className="absolute inset-x-0 -top-[9%] -bottom-[9%]" data-room-parallax>
                    <span className="absolute -inset-[3%]" data-room-depth>
                      {room.image ? (
                        <Image
                          src={room.image.url}
                          alt=""
                          fill
                          sizes="(min-width: 1024px) 19vw, (min-width: 768px) 40vw, 54vw"
                          className="object-cover"
                        />
                      ) : null}
                    </span>
                  </span>
                </span>
                <span className="mt-3 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
                  <span className="font-display text-2xl group-hover:text-walnut-deep">{room.name}</span>
                  <span className="text-sm text-ink-soft tabular">{room.count} pieces</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

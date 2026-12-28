const cards = [
  { emoji: "🐅", label: "ap-south-1", rot: -9, x: 0, y: 14, z: 1 },
  { emoji: "🛺", label: "Mumbai", rot: 8, x: 122, y: 0, z: 3 },
  { emoji: "🪷", label: "In region", rot: -4, x: 168, y: 128, z: 2 },
  { emoji: "🇮🇳", label: "Data residency", rot: 9, x: 30, y: 152, z: 1 },
] as const;

/** Decorative polaroid-style emoji cards for the India hero, mirroring the /japan hero art. */
export function IndiaHeroArt() {
  return (
    <div
      aria-hidden="true"
      className="relative hidden -mt-3 h-[285px] w-[290px] shrink-0 xl:block"
    >
      {cards.map((card) => (
        <div
          key={card.label}
          className="absolute w-[108px] border border-line-structure bg-surface-bg p-2 shadow-md"
          style={{
            left: card.x,
            top: card.y,
            zIndex: card.z,
            transform: `rotate(${card.rot}deg)`,
          }}
        >
          <div className="flex aspect-square items-center justify-center bg-surface-1 text-[46px] leading-none">
            {card.emoji}
          </div>
          <div className="mt-1.5 text-center font-mono text-[10px] text-text-tertiary">
            {card.label}
          </div>
        </div>
      ))}
    </div>
  );
}

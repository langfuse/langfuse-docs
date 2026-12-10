"use client";

import { forwardRef, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

export const SNOWMAN_MAX_BALLS = 3;

/** How Santa reacts to a snowball: splat on his face, wipe it off, get angry. */
export type SantaReaction = "splat" | "wipe" | "angry";
export const SANTA_SPLAT_MS = 250;
export const SANTA_WIPE_MS = 600;
export const SANTA_ANGRY_MS = 1850;

/** Snow on Santa's face; the wipe clears each blob as the mitten passes it. */
const SANTA_SPLAT = [
  { x: 58, y: 52, r: 8, at: 0.12 },
  { x: 64, y: 66, r: 7, at: 0.18 },
  { x: 70, y: 44, r: 6, at: 0.28 },
  { x: 70, y: 57, r: 15, at: 0.35 },
  { x: 82, y: 53, r: 8, at: 0.55 },
  { x: 78, y: 66, r: 6, at: 0.62 },
];

export function Santa({
  className,
  reaction = null,
}: {
  className?: string;
  reaction?: SantaReaction | null;
}) {
  const angry = reaction === "angry";
  const wiping = reaction === "wipe";
  return (
    <svg
      viewBox="0 0 140 190"
      aria-hidden
      className={cn(
        "adv-santa overflow-visible",
        reaction && `is-${reaction}`,
        className,
      )}
    >
      <ellipse cx="70" cy="184" rx="46" ry="5" className="adv-shadow" />
      <g className="adv-santa-body">
        {/* boots */}
        <rect x="44" y="166" width="22" height="16" rx="5" fill="#1d1d1b" />
        <rect x="74" y="166" width="22" height="16" rx="5" fill="#1d1d1b" />
        {/* sweater */}
        <path
          d="M30 172 Q26 104 70 94 Q114 104 110 172 Z"
          className="adv-santa-coat"
          fill="#b3262e"
        />
        <rect x="28" y="162" width="84" height="11" rx="5.5" fill="#fbf7ef" />
        <rect x="31" y="146" width="78" height="10" fill="#1d1d1b" />
        <rect
          x="61"
          y="143"
          width="18"
          height="16"
          rx="2"
          fill="none"
          stroke="#f2c14e"
          strokeWidth="3.5"
        />
        {/* Langfuse badge on the sweater */}
        <circle
          cx="70"
          cy="121"
          r="17"
          fill="#fbf7ef"
          stroke="#e5ddd0"
          strokeWidth="1"
        />
        <image
          href="/langfuse-icon.svg"
          x="54"
          y="105"
          width="32"
          height="32"
        />
        {/* The ad's red/blue leather, rivets and heart-shaped chrome hardware. */}
        <g className="adv-santa-harness">
          <path
            d="M45 103 L58 143 M95 103 L82 143"
            fill="none"
            stroke="#ef4557"
            strokeWidth="9"
          />
          <path
            d="M34 130 Q70 143 106 130"
            fill="none"
            stroke="#315ca8"
            strokeWidth="12"
          />
          <path
            d="M45 103 L58 143 M95 103 L82 143"
            fill="none"
            stroke="#ff8993"
            strokeWidth="1"
            strokeDasharray="2 3"
          />
          {[39, 49, 91, 101].map((x) => (
            <circle
              key={x}
              cx={x}
              cy={x < 50 || x > 90 ? 132 : 135}
              r="2"
              fill="#e3e8ef"
            />
          ))}
          <g fill="none" stroke="#dce3ea" strokeWidth="2.5">
            <circle cx="49" cy="117" r="5" />
            <circle cx="91" cy="117" r="5" />
            <path
              d="M37 137 Q32 172 61 157 M103 137 Q108 172 79 157"
              strokeDasharray="3 2"
            />
            <path d="M49 121 Q70 147 91 121" strokeDasharray="3 2" />
          </g>
          <g className="adv-santa-heart">
            <path
              d="M70 141 C58 129 52 145 70 157 C88 145 82 129 70 141Z"
              fill="#15171e"
              stroke="#e9edf6"
              strokeWidth="3"
            />
            <path
              d="M70 145 C64 139 61 145 70 151 C79 145 76 139 70 145Z"
              fill="#ef4557"
            />
          </g>
        </g>
        {/* resting arm, raised in front of the face while wiping */}
        {wiping ? null : (
          <>
            <path
              d="M36 108 Q20 126 26 146"
              stroke="#b3262e"
              strokeWidth="14"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="26" cy="149" r="8" fill="#1f5c3f" />
          </>
        )}
        {/* waving arm, a shaking fist when angry */}
        <g className="adv-santa-wave">
          <path
            d={angry ? "M104 108 Q118 90 120 60" : "M104 108 Q122 96 126 76"}
            stroke="#b3262e"
            strokeWidth="14"
            strokeLinecap="round"
            fill="none"
          />
          <circle
            cx={angry ? 120 : 126}
            cy={angry ? 55 : 72}
            r={angry ? 8.5 : 8}
            fill="#1f5c3f"
          />
          {angry ? (
            <path
              d="M114 51 h12 M114 55 h12 M114 59 h12"
              stroke="#16452f"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          ) : null}
        </g>
        {angry ? (
          <g className="adv-santa-fume" strokeWidth="3" strokeLinecap="round">
            <path d="M128 36 L131 44 M140 44 L135 50 M144 58 L136 60" />
          </g>
        ) : null}
        {/* face */}
        <circle cx="70" cy="60" r="26" fill="#f6c9a4" />
        <circle
          cx="56"
          cy="66"
          r={angry ? 6 : 5}
          fill={angry ? "#e8584f" : "#f19a8f"}
          opacity={angry ? 0.85 : 0.6}
        />
        <circle
          cx="84"
          cy="66"
          r={angry ? 6 : 5}
          fill={angry ? "#e8584f" : "#f19a8f"}
          opacity={angry ? 0.85 : 0.6}
        />
        <g className="adv-santa-eyes">
          <circle cx="61" cy="56" r="2.6" fill="#1d1d1b" />
          <circle cx="79" cy="56" r="2.6" fill="#1d1d1b" />
        </g>
        <path
          d={
            angry
              ? "M55 44 L66 50 M85 44 L74 50"
              : wiping
                ? "M55 47 L66 50 M85 47 L74 50"
                : "M56 49 Q61 46 66 49 M74 49 Q79 46 84 49"
          }
          stroke="#fbf7ef"
          strokeWidth={angry ? 3.4 : 3}
          strokeLinecap="round"
          fill="none"
        />
        <g
          className="adv-santa-harness"
          fill="#11131c"
          stroke="#8697b1"
          strokeWidth="1.5"
        >
          <path d="M46 52 L66 52 L65 62 Q55 67 49 60 Z M74 52 L94 52 L91 60 Q81 67 75 62 Z" />
          <path d="M66 55 Q70 52 74 55" fill="none" />
        </g>
        {/* beard and mustache */}
        <path
          d="M44 62 Q42 98 70 106 Q98 98 96 62 Q90 78 70 74 Q50 78 44 62 Z"
          fill="#fbf7ef"
          stroke="#e5ddd0"
          strokeWidth="1"
        />
        <ellipse
          cx="62"
          cy="71"
          rx="9"
          ry="5"
          fill="#fbf7ef"
          transform={angry ? "rotate(-12 62 71)" : undefined}
        />
        <ellipse
          cx="78"
          cy="71"
          rx="9"
          ry="5"
          fill="#fbf7ef"
          transform={angry ? "rotate(12 78 71)" : undefined}
        />
        <circle cx="70" cy="65" r="4.5" fill="#e58a7c" />
        {/* hat */}
        <path d="M44 40 Q56 0 110 14 Q94 22 98 40 Z" fill="#b3262e" />
        <circle cx="112" cy="16" r="8" fill="#fbf7ef" />
        <rect x="40" y="33" width="60" height="12" rx="6" fill="#fbf7ef" />
        {/* Drawn last so the snow also covers the Afterhours sunglasses. */}
        {reaction === "splat" || wiping ? (
          <g className="adv-santa-splat" fill="#fff" stroke="#dfe7f0">
            {SANTA_SPLAT.map(({ x, y, r, at }) => (
              <circle
                key={`${x}-${y}`}
                cx={x}
                cy={y}
                r={r}
                strokeWidth="0.8"
                style={{ "--adv-wipe-at": at } as CSSProperties}
              />
            ))}
            {reaction === "splat"
              ? [
                  [60, 70, 9],
                  [76, 72, 7],
                  [84, 64, 6],
                ].map(([x, y, h]) => (
                  <rect
                    key={x}
                    x={x - 1.6}
                    y={y}
                    width="3.2"
                    height={h}
                    rx="1.6"
                    stroke="none"
                  />
                ))
              : null}
          </g>
        ) : null}
        {wiping ? (
          <g className="adv-santa-wiper">
            <path
              d="M36 108 Q30 84 56 60"
              stroke="#b3262e"
              strokeWidth="14"
              strokeLinecap="round"
              fill="none"
            />
            <circle cx="57" cy="58" r="8.5" fill="#1f5c3f" />
            <g fill="#fff" stroke="#dfe7f0" strokeWidth="0.6">
              <circle cx="52" cy="52" r="3.4" />
              <circle cx="57" cy="50" r="3.8" />
              <circle cx="62" cy="52" r="3" />
            </g>
          </g>
        ) : null}
        {wiping ? (
          <g className="adv-santa-crumbs" fill="#fff">
            {[
              [52, 82, 2.4],
              [84, 84, 2.2],
              [62, 92, 1.8],
              [78, 96, 1.6],
            ].map(([x, y, r], i) => (
              <circle
                key={i}
                cx={x}
                cy={y}
                r={r}
                style={{ "--adv-crumb": i } as CSSProperties}
              />
            ))}
          </g>
        ) : null}
      </g>
    </svg>
  );
}

/** Snowball in the throwing hand, in the snowman's SVG viewBox coordinates. */
export const SNOWMAN_HAND = { x: 103, y: 68, width: 120, height: 160 };
export const SNOWMAN_THROW_MS = 500;
/** Point in the arm swing where the snowball leaves the hand. */
export const SNOWMAN_RELEASE_MS = 280;

type SnowmanProps = {
  hits: number;
  onThrow: () => void;
  balls: number;
  crumbling: boolean;
  hit: boolean;
  annoyed: boolean;
  throwing: boolean;
  className?: string;
};

export const Snowman = forwardRef<HTMLDivElement, SnowmanProps>(
  function Snowman(
    { hits, onThrow, balls, crumbling, hit, annoyed, throwing, className },
    ref,
  ) {
    const label = crumbling
      ? "Oops!"
      : annoyed
        ? "Hey! Take that!"
        : balls === 0
          ? "Build me. Then try me."
          : balls < SNOWMAN_MAX_BALLS
            ? `${balls} of ${SNOWMAN_MAX_BALLS}, keep going!`
            : "Done! Dare to hit me again?";
    return (
      <div
        ref={ref}
        className={cn("flex flex-col items-center gap-1", className)}
      >
        <button
          type="button"
          onClick={onThrow}
          className="adv-snowman-target"
          aria-label="Throw a snowball at the snowman"
          data-snowman
        >
          <svg
            viewBox="0 0 120 160"
            role="img"
            aria-label={`Snowman with ${balls} of ${SNOWMAN_MAX_BALLS} snowballs`}
            className={cn(
              "adv-snowman w-full overflow-visible",
              crumbling && "is-crumbling",
              hit && "is-hit",
              annoyed && "is-annoyed",
              throwing && "is-throwing",
            )}
          >
            <ellipse cx="60" cy="154" rx="44" ry="5" className="adv-shadow" />
            <path
              d="M18 154 Q30 138 46 146 Q58 134 74 146 Q90 138 102 154 Z"
              fill="#fff"
              stroke="#c9d4e2"
              strokeWidth="1.5"
            />
            {balls === 0 ? (
              <g
                fill="none"
                stroke="currentColor"
                strokeWidth="1"
                strokeDasharray="3 5"
                opacity=".25"
              >
                <circle cx="60" cy="124" r="28" />
                <circle cx="60" cy="84" r="20" />
                <circle cx="60" cy="52" r="15" />
              </g>
            ) : null}
            {balls >= 1 ? (
              <g className="adv-snowman-ball">
                <circle
                  cx="60"
                  cy="124"
                  r="28"
                  fill="#fff"
                  stroke="#c9d4e2"
                  strokeWidth="1.5"
                />
                <circle cx="60" cy="116" r="2.5" fill="#1d1d1b" />
                <circle cx="60" cy="128" r="2.5" fill="#1d1d1b" />
              </g>
            ) : null}
            {balls >= 2 ? (
              <g className="adv-snowman-ball">
                <path
                  d="M42 84 L18 70 M24 74 L16 78"
                  stroke="#6b4a2b"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <g className="adv-snowman-arm">
                  <path
                    d="M78 84 L102 70 M96 74 L104 78"
                    stroke="#6b4a2b"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                  />
                  {annoyed ? (
                    <circle
                      cx="103"
                      cy="68"
                      r="5"
                      fill="#fff"
                      stroke="#c9d4e2"
                      strokeWidth="1.2"
                      className="adv-snowman-ammo"
                    />
                  ) : null}
                </g>
                <circle
                  cx="60"
                  cy="84"
                  r="20"
                  fill="#fff"
                  stroke="#c9d4e2"
                  strokeWidth="1.5"
                />
                <circle cx="60" cy="80" r="2.2" fill="#1d1d1b" />
                <circle cx="60" cy="90" r="2.2" fill="#1d1d1b" />
              </g>
            ) : null}
            {balls >= 3 ? (
              <g className="adv-snowman-ball">
                <g className="adv-snowman-head">
                  <circle
                    cx="60"
                    cy="52"
                    r="15"
                    fill="#fff"
                    stroke="#c9d4e2"
                    strokeWidth="1.5"
                  />
                  {annoyed ? (
                    <>
                      <circle
                        cx="51"
                        cy="56"
                        r="3"
                        fill="#ff8a7a"
                        opacity=".55"
                      />
                      <circle
                        cx="69"
                        cy="56"
                        r="3"
                        fill="#ff8a7a"
                        opacity=".55"
                      />
                      <path
                        d="M51 44 L58 47 M69 44 L62 47"
                        stroke="#1d1d1b"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                      />
                    </>
                  ) : null}
                  <circle cx="55" cy="49" r="1.8" fill="#1d1d1b" />
                  <circle cx="65" cy="49" r="1.8" fill="#1d1d1b" />
                  <path d="M60 53 L74 56 L60 57 Z" fill="#f08a24" />
                  <path
                    d={annoyed ? "M54 61 Q60 57 66 61" : "M54 59 Q60 63 66 59"}
                    stroke="#1d1d1b"
                    strokeWidth="1.5"
                    fill="none"
                    strokeLinecap="round"
                  />
                  <path
                    d="M44 66 Q60 74 76 66 L76 71 Q60 79 44 71 Z"
                    fill="#b3262e"
                  />
                  <rect
                    x="66"
                    y="68"
                    width="7"
                    height="16"
                    rx="2"
                    fill="#b3262e"
                  />
                  <rect
                    x="46"
                    y="36"
                    width="28"
                    height="4"
                    rx="2"
                    fill="#1d1d1b"
                  />
                  <rect
                    x="50"
                    y="20"
                    width="20"
                    height="18"
                    rx="2"
                    fill="#1d1d1b"
                  />
                  <rect x="50" y="32" width="20" height="3" fill="#1f5c3f" />
                </g>
              </g>
            ) : null}
          </svg>
          <span className="adv-snowman-score" aria-hidden>
            {hit ? "Direct hit!" : throwing ? "Incoming!" : ""}
          </span>
        </button>
        <span className="adv-snowman-progress" aria-hidden>
          <i data-filled={hits > 0} />
          <i data-filled={hits > 1} />
        </span>
        <span
          role="status"
          className="text-center text-[11px] leading-tight text-text-tertiary sm:text-[12px]"
        >
          {label}
        </span>
      </div>
    );
  },
);

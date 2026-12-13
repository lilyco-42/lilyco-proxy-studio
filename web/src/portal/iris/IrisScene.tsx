import { useId } from "react";

export type IrisTone = "dusk" | "tide" | "rose";
/** A decorative cut-paper landscape, scaled as one viewBox. */
export function IrisScene({ tone = "dusk" }: { tone?: IrisTone }) {
  const id = "iris" + useId().replace(/:/g, "");
  const fill = (name: string) => "url(#" + id + name + ")";
  return (
    <svg
      className="ly-iris"
      data-tone={tone}
      viewBox="0 0 560 420"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={id + "sky"} x2="0" y2="1">
          <stop stopColor="var(--iris-top)" />
          <stop offset=".57" stopColor="var(--iris-mid)" />
          <stop offset=".86" stopColor="var(--iris-glow)" />
        </linearGradient>
        <linearGradient id={id + "sun"} x2="0" y2="1">
          <stop stopColor="#fff9d5" />
          <stop offset="1" stopColor="#ffce88" />
        </linearGradient>
        <clipPath id={id + "rim"}>
          <circle cx="280" cy="211" r="174" />
        </clipPath>
        <path
          id={id + "spark"}
          d="M0 -12Q1 -1 9 0Q1 1 0 12Q-1 1 -9 0Q-1 -1 0 -12Z"
        />
        <g id={id + "tree"} fill="currentColor">
          <path d="M0 -48L-7 -25L-4 -26L-11 -10L-6 -12L-15 3H15L6 -12L11 -10L4 -26L7 -25Z" />
        </g>
      </defs>
      <g fill="none" stroke="#ffe5ab" strokeWidth=".8">
        <circle cx="280" cy="211" r="183" opacity=".54" />
        <circle
          cx="280"
          cy="211"
          r="197"
          strokeDasharray="1 9"
          strokeWidth="2"
          opacity=".65"
        />
        <path
          d="M103 153Q-25 255 102 287M455 258Q597 139 451 139"
          opacity=".7"
        />
      </g>
      <g clipPath={fill("rim")}>
        <circle cx="280" cy="211" r="174" fill={fill("sky")} />
        {Array.from({ length: 58 }, (_, i) => (
          <circle
            key={i}
            cx={112 + ((i * 137) % 350)}
            cy={38 + ((i * i * 13) % 196)}
            r={0.5 + (i % 6) * 0.2}
            fill="#fffadc"
            opacity={0.4 + (i % 4) * 0.15}
          />
        ))}
        <g className="ly-orb">
          <circle cx="322" cy="190" r="87" fill="#fff2b4" opacity=".12" />
          <circle cx="322" cy="190" r="74" fill={fill("sun")} />
          <circle
            cx="322"
            cy="190"
            r="97"
            fill="none"
            stroke="#ffeed0"
            strokeWidth=".7"
            opacity=".6"
          />
        </g>
        <g fill="#fff2ca" opacity=".64">
          <path d="M87 189h125q-5 -9 -25 -9q-18 -24 -39 -4q-15 -1 -20 7Z" />
          <path d="M353 208h135l-9 -22q-25 -5 -39 8q-16 -6 -31 7Z" />
          <path d="M278 216h79l-29 -4Z" />
        </g>
        <path
          d="M90 288L165 202L193 230L229 194L291 262L351 226L383 241L444 177L486 290Z"
          fill="#675b95"
        />
        <path
          d="M87 220L156 252L185 233L222 272L281 263L368 285L409 224L459 201V349H90Z"
          fill="#434671"
        />
        <path d="M110 277H459V408H110Z" fill="#7976a6" />
        <path
          d="M303 281h39l-21 4 40 5-73 4 46 5-86 8 30 5-53 4 124 4 35-21-31-18Z"
          fill="#ffd49e"
          opacity=".85"
        />
        <g fill="#252e54">
          <path d="M92 211Q158 248 230 257L281 281L192 292L265 314L175 348L81 284Z" />
          <path d="M239 268L246 176H265L276 273ZM239 176V170H272V176ZM240 150L255 130L272 150ZM244 153H267V170H244Z" />
          <path d="M255 111L254 133H257Z M205 260V232H242V260ZM200 232L222 214L243 232Z" />
          <path d="M412 240L360 280L414 288L358 301L317 316L361 343L485 303L458 210Z" />
        </g>
        <path
          d="M249 156H254V168H249ZM257 156H263V168H257ZM254 192H258V202H254ZM254 222H258V232H254ZM215 239H220V246H215ZM224 239H229V246H224Z"
          fill="#ffe194"
        />
        <path d="M262 157L456 118V174L262 166Z" fill="#fff6ba" opacity=".19" />
        <path
          d="M90 269Q160 285 211 329Q303 307 356 328L457 261V410H90Z"
          fill="#141e40"
        />
        {Array.from({ length: 26 }, (_, i) => (
          <use
            key={i}
            href={"#" + id + "tree"}
            color="#141e40"
            transform={
              "translate(" +
              (105 + 14 * i) +
              " " +
              (339 - Math.abs(i - 12) * 4) +
              ") scale(" +
              (0.28 + ((i * 31) % 9) * 0.011 * Math.abs(i - 12)) +
              ")"
            }
          />
        ))}
        <path d="M190 116L332 70L207 116Z" fill="#fff4c6" />
        <circle cx="193" cy="116" r="3" fill="#ffedbc" />
        <path
          d="M315 166q8 -4 13 3q0 -8 12 -10M349 148q6 -3 10 2q0 -5 9 -8"
          fill="none"
          stroke="#614960"
          strokeWidth="2"
        />
      </g>
      <path
        d="M51 262C94 352 447 247 509 164"
        fill="none"
        stroke="#ffe5ab"
        opacity=".85"
      />
      <g fill="#ffe6a2">
        {[
          [78, 166, 1],
          [104, 285, 1.4],
          [440, 87, 1.3],
          [488, 275, 0.7],
          [321, 29, 0.6],
          [120, 77, 0.55],
          [170, 144, 0.5],
          [377, 100, 0.6],
          [452, 338, 0.9],
        ].map(([x, y, s], i) => (
          <g
            key={x}
            transform={"translate(" + x + " " + y + ") scale(" + s + ")"}
          >
            <use
              className="ly-spark"
              style={{ animationDelay: i * 90 + "ms" }}
              href={"#" + id + "spark"}
            />
          </g>
        ))}
      </g>
      <g fill="#ffe6a2">
        <circle cx="493" cy="180" r="4" />
        <circle cx="127" cy="311" r="2.8" />
        <circle cx="67" cy="225" r="2" />
      </g>
    </svg>
  );
}

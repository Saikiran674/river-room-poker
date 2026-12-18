export default function LoungeArt() {
  return (
    <figure
      className="loungeArt"
      aria-label="Illustration of chai, playing cards and dice on a game table"
    >
      <svg viewBox="0 0 540 430" aria-hidden="true">
        <path d="M25 62L455 18 527 348 86 410Z" fill="#be714f" />
        <path
          d="M37 66L451 30 510 337 93 395Z"
          fill="none"
          stroke="#e7b48b"
          strokeWidth="2"
        />
        <defs>
          <clipPath id="chaiCloth">
            <path d="M0 299L179 263 219 430H0Z" />
          </clipPath>
        </defs>
        <path d="M0 299L179 263 219 430H0Z" fill="#d6c4a0" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d={`M${i * 32 - 50} 280l45 160`}
            clipPath="url(#chaiCloth)"
            stroke="#a34f36"
            strokeWidth="3"
            opacity=".55"
          />
        ))}
        <ellipse
          cx="333"
          cy="201"
          rx="110"
          ry="90"
          fill="#743f31"
          opacity=".35"
        />
        <ellipse cx="326" cy="177" rx="100" ry="86" fill="#f1e5c8" />
        <ellipse
          cx="326"
          cy="177"
          rx="82"
          ry="69"
          fill="none"
          stroke="#c3ae89"
          strokeWidth="2"
        />
        <path
          d="M375 137c72-20 72 65 6 57"
          fill="none"
          stroke="#e6d4af"
          strokeWidth="20"
        />
        <path d="M269 144l12 63c5 37 94 37 99-3l9-60" fill="#e8d8b5" />
        <ellipse cx="329" cy="145" rx="60" ry="49" fill="#fff1d6" />
        <ellipse cx="329" cy="145" rx="49" ry="38" fill="#9a532c" />
        <path
          d="M290 148q25-45 73-13"
          fill="none"
          stroke="#c58c4f"
          strokeWidth="6"
        />
        <g
          className="chaiSteam"
          fill="none"
          stroke="#f6e7cb"
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".65"
        >
          <path d="M314 89c-17-25 19-32 3-57" />
          <path d="M343 87c-17-20 15-24 4-42" />
        </g>
        <g transform="translate(112 126) rotate(-16)">
          <rect
            x="9"
            y="13"
            width="112"
            height="164"
            rx="7"
            fill="#633d30"
            opacity=".35"
          />
          <rect width="112" height="164" rx="7" fill="#ece4cf" />
          <text x="13" y="32" fontSize="27" fill="#a14636" fontFamily="Georgia">
            K
          </text>
          <path d="M56 58l23 30-23 30-23-30Z" fill="#a14636" />
        </g>
        <g transform="translate(165 162) rotate(8)">
          <rect
            x="9"
            y="13"
            width="112"
            height="164"
            rx="7"
            fill="#633d30"
            opacity=".3"
          />
          <rect width="112" height="164" rx="7" fill="#fff3d9" />
          <text x="13" y="32" fontSize="27" fill="#263b32" fontFamily="Georgia">
            A
          </text>
          <path
            d="M56 58c-9 15-28 25-26 40 2 15 21 18 26 4 5 14 24 11 26-4 2-15-17-25-26-40Zm-5 43-7 21h24l-7-21"
            fill="#263b32"
          />
        </g>
        <g transform="translate(354 294) rotate(-12)">
          <rect
            x="6"
            y="8"
            width="63"
            height="63"
            rx="12"
            fill="#743f31"
            opacity=".4"
          />
          <rect width="63" height="63" rx="10" fill="#f9e9c7" />
          {[
            [16, 16],
            [47, 16],
            [31, 31],
            [16, 47],
            [47, 47],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4.5" fill="#293e35" />
          ))}
        </g>
        <g transform="translate(94 328)">
          <ellipse cy="8" rx="34" ry="13" fill="#17352d" />
          <ellipse
            rx="34"
            ry="13"
            fill="#426552"
            stroke="#ead9b7"
            strokeWidth="3"
            strokeDasharray="8 9"
          />
          <ellipse rx="23" ry="8" fill="none" stroke="#ead9b7" />
        </g>
      </svg>
      <figcaption>THE USUAL GANG. A NEW FAVOURITE NIGHT.</figcaption>
    </figure>
  )
}

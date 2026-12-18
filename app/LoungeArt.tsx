export default function Art() {
  function stack(x: number, y: number, n: number, color: string) {
    return (
      <g transform={`translate(${x} ${y})`}>
        <ellipse rx="54" ry="21" fill="#001008" filter="url(#blur)" />
        {Array.from({ length: n }, (_, i) => (
          <g key={i} transform={`translate(0 ${-8 * i})`}>
            <rect x="-42" y="-8" width="84" height="9" fill={color} />
            <ellipse rx="42" ry="16" fill={color} stroke="#140d08" />
            <path
              d="M-40 -4v10 M-24 5v9 M5 7v9 M32 1v10"
              stroke="#eadab1"
              strokeWidth="7"
            />
            <ellipse rx="42" ry="16" cy="-8" fill={color} stroke="#170f0a" />
            <ellipse
              rx="37"
              ry="14"
              cy="-8"
              fill="none"
              stroke="#fff1cb"
              strokeWidth="7"
              strokeDasharray="11 16"
            />
            <ellipse
              rx="29"
              ry="10"
              cy="-8"
              fill={color}
              stroke="#e8c281"
              strokeWidth="1.5"
            />
            <text y="1" transform="scale(1 .55)" fontSize="29" fill="#ffe9bc">
              ♠
            </text>
          </g>
        ))}
      </g>
    )
  }
  return (
    <svg
      className="art"
      viewBox="0 0 600 285"
      aria-label="Royal flush, poker chips and a steaming cup of chai"
      textAnchor="middle"
      fontFamily="Georgia,serif"
    >
      <defs>
        <filter id="blur">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <linearGradient id="paper" x2="0.4" y2="1">
          <stop stopColor="#fffdf1" />
          <stop offset="1" stopColor="#e7d6b4" />
        </linearGradient>
      </defs>
      <ellipse
        cx="300"
        cy="254"
        rx="239"
        ry="20"
        fill="#00160f"
        opacity=".7"
        filter="url(#blur)"
      />
      {['10', 'J', 'Q', 'K', 'A'].map((v, i) => (
        <g
          key={v}
          transform={`rotate(${(i - 2) * 13} 300 425) translate(233 16)`}
        >
          <rect
            x="-5"
            y="3"
            width="140"
            height="207"
            rx="12"
            opacity=".5"
            filter="url(#blur)"
          />
          <rect
            width="134"
            height="205"
            rx="11"
            fill="url(#paper)"
            stroke="#b99860"
            strokeWidth="1.5"
          />
          <rect
            x="6"
            y="6"
            width="122"
            height="193"
            rx="7"
            fill="none"
            stroke="#c69c5a"
          />
          {[0, 180].map((d) => (
            <g key={d} transform={`rotate(${d} 67 102.5)`} fill="#142822">
              <text x="23" y="39" fontSize="33" letterSpacing="-2">
                {v}
              </text>
              <text x="23" y="65" fontSize="29">
                ♠
              </text>
            </g>
          ))}
          <text x="68" y="142" fontSize="126" fill="#122b24">
            ♠
          </text>
          <path d="M68 92l7 13-7 13-7-13Z" fill="#deb369" />
        </g>
      ))}
      {stack(110, 237, 7, '#a53526')}
      {stack(169, 251, 3, '#183f38')}
      {stack(482, 237, 9, '#152e29')}
      {stack(430, 252, 5, '#b43929')}
      {stack(523, 254, 2, '#bd8530')}
      <g transform="translate(300 215)">
        <defs>
          <linearGradient id="cup">
            <stop stopColor="#ad773e" />
            <stop offset=".18" stopColor="#fff1bf" />
            <stop offset=".5" stopColor="#ffe3a6" />
            <stop offset="1" stopColor="#c28a41" />
          </linearGradient>
          <radialGradient id="tea">
            <stop stopColor="#e99a48" />
            <stop offset=".86" stopColor="#b75719" />
            <stop offset="1" stopColor="#733411" />
          </radialGradient>
        </defs>
        <ellipse cy="46" rx="80" ry="12" fill="#001b15" filter="url(#blur)" />
        <ellipse cy="39" rx="70" ry="13" fill="#855126" />
        <ellipse
          cy="36"
          rx="70"
          ry="13"
          fill="url(#cup)"
          stroke="#f7c67d"
          strokeWidth="2"
        />
        <ellipse cy="35" rx="52" ry="8" fill="#9a6027" />
        <path
          d="M39 -7C86 -28 72 25 37 23"
          fill="none"
          stroke="url(#cup)"
          strokeWidth="9"
        />
        <path
          d="M-48 -14Q-45 42 0 42T48 -14"
          fill="url(#cup)"
          stroke="#a26326"
        />
        <ellipse cy="-14" rx="48" ry="11" fill="#fff0c7" stroke="#dbad68" />
        <ellipse cy="-12" rx="43" ry="8" fill="url(#tea)" />
        <path
          d="M-38 -13Q-25 -19 9 -17"
          stroke="#ffd48b"
          strokeWidth="2"
          fill="none"
        />
        <path
          d="M-45 0Q0 14 45 0"
          stroke="#0c5341"
          fill="none"
          strokeWidth="3"
        />
        <text y="34" fontSize="31" fill="#073c32">
          ♠
        </text>
        <g
          stroke="#fff3d0"
          strokeWidth="4"
          opacity=".83"
          fill="none"
          strokeLinecap="round"
        >
          <path d="M-15 -29c-17-16 15-21 1-36M3 -29c-20-21 19-30 1-51M19 -29c-14-13 11-18 2-31" />
        </g>
      </g>
    </svg>
  )
}

const cream = '#f5ead2',
  ink = '#263c35',
  red = '#a64b38',
  gold = '#d7a64b'
function Suit({ x = 0, y = 0, redSuit = false }) {
  return (
    <g transform={`translate(${x} ${y})`} fill={redSuit ? red : ink}>
      {redSuit ? (
        <path d="M0-20 15 0 0 20-15 0Z" />
      ) : (
        <path d="M0-22C-8-10-22-4-21 7c1 12 17 14 21 2 4 12 20 10 21-2C22-4 8-10 0-22Zm-4 30-5 16H9L4 8Z" />
      )}
    </g>
  )
}
function Cards({ mode }) {
  const ranks =
    mode === 'blackjack'
      ? ['A', 'J']
      : mode === 'teen'
        ? ['A', 'A', 'A']
        : mode === 'rummy'
          ? ['7', '8', '9', '10']
          : ['A', 'K']
  return (
    <g>
      {ranks.map((rank, i) => (
        <g
          className={'piece piece' + i}
          key={i}
          transform={`translate(${(320 - (76 + (ranks.length - 1) * 42)) / 2 + i * 42} ${43 - Math.sin(i) * 8}) rotate(${(i - (ranks.length - 1) / 2) * 12} 35 53)`}
        >
          <rect
            x="5"
            y="6"
            width="76"
            height="108"
            rx="5"
            fill="#000"
            opacity=".14"
          />
          <rect width="76" height="108" rx="5" fill={cream} />
          <text
            x="9"
            y="23"
            fontFamily="Georgia"
            fontSize="21"
            fill={i % 2 ? red : ink}
          >
            {rank}
          </text>
          <Suit x={38} y={63} redSuit={i % 2 === 1} />
        </g>
      ))}
      {mode === 'poker' && (
        <g transform="translate(242 140)">
          {[12, 6, 0].map((y) => (
            <g key={y}>
              <ellipse
                cy={y}
                rx="28"
                ry="10"
                fill={red}
                stroke={cream}
                strokeWidth="2"
                strokeDasharray="7 7"
              />
              <ellipse cy={y} rx="18" ry="6" fill="none" stroke={cream} />
            </g>
          ))}
        </g>
      )}
    </g>
  )
}
function Die({ x = 0, y = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(12 27 27)`}>
      <rect x="4" y="6" width="54" height="54" rx="9" fill="#0002" />
      <rect width="54" height="54" rx="8" fill={cream} />
      {[
        [13, 13],
        [40, 13],
        [27, 27],
        [13, 40],
        [40, 40],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3.7" fill={ink} />
      ))}
    </g>
  )
}
function Illustration({ mode }) {
  if (['poker', 'rummy', 'teen', 'blackjack'].includes(mode))
    return <Cards mode={mode} />
  if (mode === 'pool')
    return (
      <g className="piece">
        <path d="M26 171 283 20" stroke={cream} strokeWidth="7" />
        <circle cx="174" cy="110" r="44" fill={ink} />
        <circle cx="174" cy="110" r="19" fill={cream} />
        <text
          x="174"
          y="119"
          textAnchor="middle"
          fontSize="27"
          fontFamily="Georgia"
          fill={ink}
        >
          8
        </text>
        <circle cx="105" cy="65" r="23" fill={cream} />
        <path
          d="M151 84q8-10 19-10"
          stroke="#fff6"
          strokeWidth="4"
          fill="none"
        />
      </g>
    )
  if (mode === 'bowling')
    return (
      <g>
        <g className="piece" fill={cream}>
          {[105, 144, 183].map((x, i) => (
            <g
              key={x}
              transform={`translate(${x} ${29 + (i % 2) * 13}) rotate(${(i - 1) * 12} 15 60)`}
            >
              <path d="M8 0h14q8 4 1 23c-8 21 14 35 12 66q-1 17-20 17T-5 89C-7 58 15 44 7 23Q0 4 8 0" />
              <path d="M7 26h17m-18 8h19" stroke={red} strokeWidth="5" />
            </g>
          ))}
        </g>
        <circle cx="211" cy="136" r="34" fill={ink} />
        {[
          [204, 124],
          [216, 121],
          [212, 135],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="4" fill="#728777" />
        ))}
      </g>
    )
  if (mode === 'racing')
    return (
      <g>
        <path
          d="M-20 180 99-20h142L141 200"
          stroke={cream}
          strokeWidth="3"
          fill={ink}
        />
        <path
          d="M56 190 182-20"
          stroke={cream}
          strokeWidth="3"
          strokeDasharray="18 14"
        />
        <g className="piece" transform="translate(154 43) rotate(30)">
          <rect x="-7" y="16" width="54" height="56" rx="5" fill="#182824" />
          <rect width="40" height="91" rx="12" fill={red} />
          <path d="M5 26h30l-3 20H8Z" fill="#d6d9c3" />
          <path d="M8 62h24v14H8Z" fill={ink} />
          <path d="M19 3v20m0 56v10" stroke={cream} strokeWidth="4" />
        </g>
      </g>
    )
  if (mode === 'chess')
    return (
      <g>
        <path d="m64 151 126-99 85 55-126 91Z" fill={cream} opacity=".3" />
        <g className="piece" fill={ink}>
          <path d="M124 147h89v12h-89zm8-15h73v13h-73zm13-9c2-24 27-36 25-59l-24 17-16-15 18-28 32-15 8-17 8 17c35 40 5 63 3 100Z" />
          <circle cx="170" cy="45" r="3" fill={cream} />
        </g>
      </g>
    )
  if (mode === 'ludo' || mode === 'snakes')
    return (
      <g>
        <g transform="translate(71 24) rotate(-9 75 65)">
          <rect width="152" height="134" rx="3" fill={cream} />
          {Array.from({ length: 25 }, (_, i) => (
            <rect
              key={i}
              x={9 + (i % 5) * 27}
              y={9 + Math.floor(i / 5) * 23}
              width="26"
              height="22"
              fill={(i + (i % 5)) % 3 === 0 ? red : ink}
              opacity=".28"
            />
          ))}
          {mode === 'snakes' ? (
            <>
              <path
                d="M31 103 101 31m-53 83 70-72M43 90l17 10m0-29 17 10m0-28 17 10m0-28 17 10"
                stroke={red}
                strokeWidth="4"
              />
              <path
                d="M30 38c85-31 1 60 84 60"
                stroke={ink}
                strokeWidth="8"
                fill="none"
                strokeLinecap="round"
              />
            </>
          ) : (
            <g fill={red}>
              <circle cx="44" cy="43" r="16" />
              <circle cx="109" cy="91" r="16" />
            </g>
          )}
        </g>
        <g className="piece">
          <Die x={207} y={105} />
        </g>
      </g>
    )
  if (mode === 'cricket')
    return (
      <g className="piece">
        <g transform="translate(113 18) rotate(32 30 80)">
          <rect x="20" width="15" height="65" rx="5" fill={ink} />
          <rect x="7" y="53" width="42" height="110" rx="7" fill={cream} />
          <rect x="16" y="70" width="24" height="32" fill={red} />
        </g>
        <circle cx="223" cy="121" r="26" fill={red} />
        <path
          d="M205 103q32 2 33 37"
          stroke={cream}
          fill="none"
          strokeWidth="3"
          strokeDasharray="3 3"
        />
      </g>
    )
  if (mode === 'tambola')
    return (
      <g>
        <g transform="translate(49 36) rotate(-9 90 60)">
          <rect width="185" height="112" rx="5" fill={cream} />
          <rect x="9" y="9" width="167" height="22" fill={red} />
          {Array.from({ length: 15 }, (_, i) => (
            <g key={i}>
              <rect
                x={9 + (i % 5) * 33}
                y={37 + Math.floor(i / 5) * 22}
                width="33"
                height="22"
                stroke="#bcad8e"
                fill="none"
              />
              <text
                x={25 + (i % 5) * 33}
                y={53 + Math.floor(i / 5) * 22}
                textAnchor="middle"
                fill={ink}
                fontSize="13"
              >
                {[7, 22, 43, 61, 88, 4, 18, 37, 58, 73, 9, 26, 46, 65, 90][i]}
              </text>
            </g>
          ))}
        </g>
        <g className="piece">
          <circle cx="245" cy="126" r="34" fill={gold} />
          <circle cx="245" cy="126" r="24" fill={cream} />
          <text
            x="245"
            y="135"
            textAnchor="middle"
            fontSize="27"
            fontFamily="Georgia"
            fill={ink}
          >
            22
          </text>
        </g>
      </g>
    )
  if (mode === 'draw')
    return (
      <g>
        <path d="M66 30h165v129H66Z" fill={cream} />
        <path
          d="m96 124 33-50 33 50Zm56-52 17-19 24 13-9 31"
          fill="none"
          stroke={red}
          strokeWidth="3"
        />
        <g className="piece" transform="translate(230 22) rotate(35)">
          <path d="M0 0h17v116L8 137 0 116Z" fill={gold} />
          <path d="m0 116 8 21 9-21" fill={cream} />
          <path d="m5 130 3 7 4-7" fill={ink} />
          <path d="M0 10h17" stroke={red} strokeWidth="16" />
        </g>
      </g>
    )
  if (mode === 'mafia')
    return (
      <g className="piece">
        <path d="m102 90 16-59h82l18 59Z" fill={ink} />
        <ellipse cx="160" cy="91" rx="88" ry="12" fill={ink} />
        <path d="m119 63-4 14h90l-4-14" fill={red} />
        <path
          d="M103 119q29-25 57 0 29-25 57 0l-12 30q-25 14-45-7-20 21-45 7Z"
          fill={ink}
        />
        <path d="m119 123 23 6m36 0 23-6" stroke={cream} strokeWidth="5" />
      </g>
    )
  if (mode === 'act')
    return (
      <g className="piece" transform="translate(79 42) rotate(-8 80 50)">
        <rect y="31" width="164" height="92" rx="5" fill={ink} />
        <path d="M0 13 157-13l5 26L5 40Z" fill={cream} />
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d={`m${i * 33 + 7} ${12 - i * 5} 17 -3 13 22 -18 3Z`}
            fill={ink}
          />
        ))}
        <path d="M23 61h119M23 86h79" stroke={cream} strokeWidth="3" />
      </g>
    )
  if (mode === 'dare')
    return (
      <g className="piece">
        <path
          d="M166 15c17 36-12 38 3 58 6-17 18-20 24-24-4 29 30 38 25 73-6 52-94 57-112 8-17-46 52-65 60-115Z"
          fill={red}
        />
        <path
          d="M159 82c7 28-24 27-17 56 5 23 42 24 45-2 3-20-14-28-13-42-8 9-5 16-15 22Z"
          fill={gold}
        />
      </g>
    )
  return (
    <g className="piece">
      <path d="M64 39h142v85h-87l-27 25v-25H64Z" fill={cream} />
      <path d="M179 76h76v69h-17v19l-24-19h-35Z" fill={red} />
      {mode === 'quiz' ? (
        <text
          x="133"
          y="106"
          textAnchor="middle"
          fontSize="68"
          fontFamily="Georgia"
          fill={ink}
        >
          ?
        </text>
      ) : mode === 'vote' ? (
        <path
          d="m103 82 19 18 35-38"
          stroke={ink}
          strokeWidth="8"
          fill="none"
        />
      ) : (
        <>
          <path d="M87 65h95M87 83h78M87 101h48" stroke={ink} strokeWidth="4" />
          <path d="m203 96 27 27m0-27-27 27" stroke={cream} strokeWidth="4" />
        </>
      )}
    </g>
  )
}
const grounds = {
  pool: '#a6b7a0',
  blackjack: '#c5ad8c',
  racing: '#bd7758',
  chess: '#c2bba0',
  bowling: '#d4ad70',
  tambola: '#b5bca5',
  snakes: '#c4987c',
  ludo: '#c7b998',
  rummy: '#b7bd9d',
  teen: '#c7957c',
  cricket: '#b5c1b2',
  poker: '#c5a16f',
  mafia: '#a6aea0',
  draw: '#d2b270',
  act: '#b6b9a6',
  quiz: '#c8a98b',
  lie: '#acb8ae',
  dare: '#cdb78b',
  vote: '#b3b99b',
}
export default function Cover({ mode }) {
  return (
    <svg
      className="gameCover"
      viewBox="0 0 320 190"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="320" height="190" fill={grounds[mode] || '#b6b7a0'} />
      <circle cx="276" cy="-8" r="115" fill={cream} opacity=".1" />
      <Illustration mode={mode} />
    </svg>
  )
}

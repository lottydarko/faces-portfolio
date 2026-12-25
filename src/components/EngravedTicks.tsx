interface TickSpec {
  offsetPx: number;
  lengthPx: number;
}

const LEFT_CLUSTERS: { topPercent: number; ticks: TickSpec[] }[] = [
  {
    topPercent: 19,
    ticks: [
      { offsetPx: 0, lengthPx: 9 },
      { offsetPx: 7, lengthPx: 5 },
      { offsetPx: 17, lengthPx: 13 },
      { offsetPx: 23, lengthPx: 6 },
    ],
  },
  {
    topPercent: 64,
    ticks: [
      { offsetPx: 0, lengthPx: 6 },
      { offsetPx: 11, lengthPx: 12 },
      { offsetPx: 18, lengthPx: 5 },
      { offsetPx: 29, lengthPx: 8 },
    ],
  },
];

const RIGHT_CLUSTERS: { topPercent: number; ticks: TickSpec[] }[] = [
  {
    topPercent: 36,
    ticks: [
      { offsetPx: 0, lengthPx: 11 },
      { offsetPx: 9, lengthPx: 5 },
      { offsetPx: 15, lengthPx: 8 },
    ],
  },
  {
    topPercent: 81,
    ticks: [
      { offsetPx: 0, lengthPx: 7 },
      { offsetPx: 12, lengthPx: 13 },
      { offsetPx: 21, lengthPx: 5 },
    ],
  },
];

export function EngravedTicks() {
  return (
    <>
      {/* Subtle leather-brown vertical edge framing */}
      <div
        className="pointer-events-none fixed inset-y-0 left-0 z-25 w-5"
        style={{
          background:
            'linear-gradient(to right, rgba(34, 21, 13, 0.36), rgba(34, 21, 13, 0))',
        }}
      />
      <div
        className="pointer-events-none fixed inset-y-0 right-0 z-25 w-5"
        style={{
          background:
            'linear-gradient(to left, rgba(34, 21, 13, 0.36), rgba(34, 21, 13, 0))',
        }}
      />

      {/* Sparse engraved measurement tick clusters along left edge (opacity < 0.35) */}
      <div className="pointer-events-none fixed inset-y-0 left-0 z-25 opacity-[0.28]">
        {LEFT_CLUSTERS.map((cluster, ci) => (
          <div
            key={ci}
            className="absolute left-0"
            style={{ top: `${cluster.topPercent}%` }}
          >
            {cluster.ticks.map((tick, ti) => (
              <div
                key={ti}
                className="absolute left-0"
                style={{ top: `${tick.offsetPx}px`, width: `${tick.lengthPx}px` }}
              >
                <div className="h-px w-full bg-[#070402]" />
                <div className="h-px w-full bg-[#c9985a]/55" />
              </div>
            ))}
          </div>
        ))}
      </div>

      {/* Sparse engraved measurement tick clusters along right edge (opacity < 0.35) */}
      <div className="pointer-events-none fixed inset-y-0 right-0 z-25 opacity-[0.26]">
        {RIGHT_CLUSTERS.map((cluster, ci) => (
          <div
            key={ci}
            className="absolute right-0"
            style={{ top: `${cluster.topPercent}%` }}
          >
            {cluster.ticks.map((tick, ti) => (
              <div
                key={ti}
                className="absolute right-0"
                style={{ top: `${tick.offsetPx}px`, width: `${tick.lengthPx}px` }}
              >
                <div className="h-px w-full bg-[#070402]" />
                <div className="h-px w-full bg-[#c9985a]/55" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

interface LevelIndicatorProps {
  levelTextRef: React.RefObject<HTMLSpanElement | null>;
  wrapperRef: React.RefObject<HTMLDivElement | null>;
  ticksRef: React.RefObject<HTMLDivElement | null>;
}

const TOTAL_LEVELS = 6;

export function LevelIndicator({
  levelTextRef,
  wrapperRef,
  ticksRef,
}: LevelIndicatorProps) {
  return (
    <div
      ref={wrapperRef}
      className="pointer-events-none fixed top-6 left-7 z-30 flex items-center gap-3 opacity-0"
    >
      <div ref={ticksRef} className="flex items-center gap-1">
        {Array.from({ length: TOTAL_LEVELS }).map((_, idx) => (
          <span
            key={idx}
            className="block h-[7px] w-px bg-[#b08d57]/30 transition-all duration-150"
          />
        ))}
      </div>
      <span
        ref={levelTextRef}
        className="font-roman text-[11px] tracking-[0.34em] text-[#c9a165]"
        style={{
          textShadow: '0 1px 2px #050302, 0 2px 14px rgba(0,0,0,0.95)',
        }}
      >
        LEVEL I
      </span>
    </div>
  );
}

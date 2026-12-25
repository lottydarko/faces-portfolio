import { forwardRef, useImperativeHandle, useRef } from 'react';

export interface FastTravelVisualHandle {
  update: (speedNorm: number, travelDir: number, elapsed: number) => void;
}

interface StreakLine {
  xNorm: number;
  yNorm: number;
  speed: number;
  len: number;
  width: number;
  alpha: number;
  color: string;
}

const STREAK_COUNT = 54;

function createStreakLines(): StreakLine[] {
  const lines: StreakLine[] = [];
  for (let i = 0; i < STREAK_COUNT; i++) {
    // Bias speed lines to left/right architectural corridors so center sightline stays open
    const side = i % 2 === 0 ? -1 : 1;
    const distFromEdge = Math.pow(((i * 37) % 100) / 100, 1.35) * 0.34;
    const xNorm = side < 0 ? distFromEdge : 1 - distFromEdge;
    lines.push({
      xNorm,
      yNorm: ((i * 53) % 100) / 100,
      speed: 1.3 + ((i * 19) % 100) / 72,
      len: 0.11 + ((i * 23) % 100) / 420,
      width: 0.7 + ((i * 11) % 100) / 110,
      alpha: 0.11 + ((i * 29) % 100) / 380,
      color: i % 5 === 0 ? '#7ea065' : i % 3 === 0 ? '#fff1d6' : '#d69d56',
    });
  }
  return lines;
}

export const FastTravelEffect = forwardRef<FastTravelVisualHandle>(
  function FastTravelEffect(_, ref) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const washRef = useRef<HTMLDivElement | null>(null);
    const streaksRef = useRef<StreakLine[]>(createStreakLines());
    const phaseRef = useRef(0);

    useImperativeHandle(ref, () => ({
      update: (speedNorm: number, travelDir: number, elapsed: number) => {
        const canvas = canvasRef.current;
        const wash = washRef.current;
        if (!canvas || !wash) return;

        const intensity = Math.max(0, Math.min(1, speedNorm));

        if (intensity < 0.015) {
          if (canvas.style.opacity !== '0') {
            canvas.style.opacity = '0';
            wash.style.opacity = '0';
          }
          return;
        }

        // Resize canvas only if viewport changed
        const targetW = Math.min(1280, Math.floor(window.innerWidth * 0.75));
        const targetH = Math.min(900, Math.floor(window.innerHeight * 0.75));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        ctx.clearRect(0, 0, targetW, targetH);

        // Peripheral vertical motion blur bands (columns, marble & vines streaking past edges)
        const blurAlpha = intensity * 0.28;
        const leftBlur = ctx.createLinearGradient(0, 0, targetW * 0.22, 0);
        leftBlur.addColorStop(0, `rgba(28, 21, 15, ${blurAlpha})`);
        leftBlur.addColorStop(0.45, `rgba(54, 42, 26, ${blurAlpha * 0.52})`);
        leftBlur.addColorStop(1, 'rgba(28, 21, 15, 0)');
        ctx.fillStyle = leftBlur;
        ctx.fillRect(0, 0, targetW * 0.22, targetH);

        const rightBlur = ctx.createLinearGradient(targetW, 0, targetW * 0.78, 0);
        rightBlur.addColorStop(0, `rgba(24, 28, 19, ${blurAlpha})`);
        rightBlur.addColorStop(0.45, `rgba(48, 42, 26, ${blurAlpha * 0.52})`);
        rightBlur.addColorStop(1, 'rgba(24, 28, 19, 0)');
        ctx.fillStyle = rightBlur;
        ctx.fillRect(targetW * 0.78, 0, targetW * 0.22, targetH);

        // Travel down (dir < 0): streaks rush UPWARD; travel up (dir > 0): streaks rush DOWNWARD
        const flowSign = travelDir <= 0 ? -1 : 1;
        phaseRef.current = elapsed * (1.8 + intensity * 2.6);

        const lines = streaksRef.current;
        for (let i = 0; i < lines.length; i++) {
          const s = lines[i];
          const x = s.xNorm * targetW;
          const rawY = (s.yNorm + flowSign * phaseRef.current * s.speed) % 1;
          const yHead = (rawY < 0 ? rawY + 1 : rawY) * targetH;
          const streakPx = s.len * targetH * (0.35 + intensity * 0.92);
          const yTail = yHead - flowSign * streakPx;

          const g = ctx.createLinearGradient(x, yTail, x, yHead);
          g.addColorStop(0, 'rgba(255, 232, 190, 0)');
          g.addColorStop(0.55, s.color);
          g.addColorStop(1, 'rgba(255, 240, 210, 0)');

          ctx.globalAlpha = s.alpha * intensity;
          ctx.strokeStyle = g;
          ctx.lineWidth = s.width * (0.75 + intensity * 0.65);
          ctx.beginPath();
          ctx.moveTo(x, yTail);
          ctx.lineTo(x, yHead);
          ctx.stroke();
        }
        ctx.globalAlpha = 1;

        canvas.style.opacity = Math.min(1, intensity * 0.92).toFixed(3);

        // Directional golden-hour light whoosh: restrained warm sweep without harsh flash
        if (travelDir > 0) {
          wash.style.background =
            'radial-gradient(ellipse 95% 48% at 50% -6%, rgba(255, 224, 158, 0.22) 0%, rgba(214, 155, 78, 0.08) 48%, rgba(20, 15, 11, 0) 85%)';
        } else {
          wash.style.background =
            'radial-gradient(ellipse 95% 48% at 50% 106%, rgba(214, 145, 68, 0.19) 0%, rgba(120, 72, 32, 0.09) 48%, rgba(20, 15, 11, 0) 85%)';
        }
        wash.style.opacity = (intensity * 0.72).toFixed(3);
      },
    }));

    return (
      <>
        <div
          ref={washRef}
          className="pointer-events-none fixed inset-0 z-18 opacity-0"
        />
        <canvas
          ref={canvasRef}
          className="pointer-events-none fixed inset-0 z-18 h-full w-full opacity-0"
          aria-hidden="true"
        />
      </>
    );
  },
);

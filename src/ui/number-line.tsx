import { type KeyboardEvent, type PointerEvent, type ReactNode, useRef } from 'react';

/** a number line to answer on: from min to max in steps, a number every label steps, a jump from start */
export interface LineSpec {
  min: number;
  max: number;
  step: number;
  label: number;
  start?: number | null;
}

export interface NumberLineProps {
  spec: LineSpec;
  /** where the marker is (null: no answer yet) */
  value: number | null;
  /** answered: it no longer moves, and the marker shows whether it was right */
  done?: boolean;
  ok?: boolean;
  /** drawn narrower for a phone, so the numbers stay readable */
  narrow?: boolean;
  /** the marker moved there (by a click, a drag or a key) */
  onChange?: (value: number) => void;
}

/** a negative number as the page writes it, with a real minus sign */
const signed = (v: number) => String(v).replace('-', '−');

/** The number line a learner answers on (views.js lineHtml): click or drag the marker, or move it with the arrow keys
    (Page Up and Down by a labelled step, Home and End to the ends). */
export function NumberLine({
  spec,
  value,
  done = false,
  ok = false,
  narrow = false,
  onChange,
}: NumberLineProps): ReactNode {
  const n = (spec.max - spec.min) / spec.step,
    W = narrow ? 340 : 640,
    pad = 18,
    u = (W - 2 * pad) / n,
    X = (x: number) => pad + ((x - spec.min) / spec.step) * u,
    clamp = (v: number) => Math.max(spec.min, Math.min(spec.max, v));
  const label = narrow && n / spec.label > 6 ? spec.label * 2 : spec.label;
  const dragging = useRef(false);
  const at = (ev: PointerEvent<SVGSVGElement>) => {
    const r = ev.currentTarget.getBoundingClientRect();
    return clamp(+(spec.min + Math.round((((ev.clientX - r.left) * W) / r.width - pad) / u) * spec.step).toFixed(6));
  };
  const move = (v: number) => {
    if (!done && onChange) onChange(v);
  };
  const onKeyDown = (ev: KeyboardEvent<SVGSVGElement>) => {
    const cur = value ?? spec.min,
      big = spec.label * spec.step;
    const v = (
      {
        ArrowLeft: cur - spec.step,
        ArrowDown: cur - spec.step,
        ArrowRight: cur + spec.step,
        ArrowUp: cur + spec.step,
        PageDown: cur - big,
        PageUp: cur + big,
        Home: spec.min,
        End: spec.max,
      } as Record<string, number>
    )[ev.key];
    if (v == null || done) return;
    ev.preventDefault();
    ev.stopPropagation();
    move(clamp(+v.toFixed(6)));
  };
  const ticks: ReactNode[] = [];
  for (let k = 0; k <= n; k++) {
    const x = +(spec.min + k * spec.step).toFixed(6),
      big = Math.abs(x / label - Math.round(x / label)) < 1e-9;
    ticks.push(
      <line
        key={`t${k}`}
        className={big ? 'nl-tick big' : 'nl-tick'}
        x1={X(x)}
        y1={big ? 34 : 38}
        x2={X(x)}
        y2={big ? 54 : 50}
      />,
    );
    if (big)
      ticks.push(
        <text key={`n${k}`} className="nl-num" x={X(x)} y="74" textAnchor="middle">
          {signed(x)}
        </text>,
      );
  }
  const start = spec.start;
  return (
    <div className="nline-wrap">
      <svg
        className="nline"
        viewBox={`0 0 ${W} 100`}
        width={W}
        height="100"
        // biome-ignore lint/a11y/noNoninteractiveElementToInteractiveRole: the drawing of the line is the slider, as on the old page (an input range can't draw it)
        role="slider"
        aria-disabled={done || undefined}
        tabIndex={done ? undefined : 0}
        aria-label="Number line: drag the marker to your answer"
        aria-valuemin={spec.min}
        aria-valuemax={spec.max}
        aria-valuenow={value == null ? spec.min : value}
        aria-valuetext={value == null ? 'no answer yet' : signed(value)}
        data-u={u}
        data-pad={pad}
        data-w={W}
        onKeyDown={onKeyDown}
        onPointerDown={(ev) => {
          if (ev.button > 0 || done) return;
          dragging.current = true;
          try {
            ev.currentTarget.setPointerCapture(ev.pointerId);
          } catch {
            /* fine */
          }
          move(at(ev));
        }}
        onPointerMove={(ev) => {
          if (dragging.current) move(at(ev));
        }}
        onPointerUp={() => {
          dragging.current = false;
        }}
        onPointerCancel={() => {
          dragging.current = false;
        }}
      >
        <line className="nl-axis" x1={pad - 10} y1="44" x2={W - pad + 10} y2="44" />
        {ticks}
        {start != null && start !== spec.min ? (
          <>
            <circle className="nl-start" cx={X(start)} cy="44" r="6" />
            <text className="nl-tag" x={X(start)} y="94" textAnchor="middle">
              start
            </text>
          </>
        ) : null}
        <path
          className="nl-jump"
          d={
            value != null && start != null && value !== start
              ? `M${X(start)} 30 Q${(X(start) + X(value)) / 2} 8 ${X(value)} 30`
              : ''
          }
        />
        {value != null ? (
          <g className={done ? (ok ? 'nl-mark ok' : 'nl-mark no') : 'nl-mark'} transform={`translate(${X(value)} 44)`}>
            <circle r="9" />
            <text y="-16" textAnchor="middle">
              {signed(value)}
            </text>
          </g>
        ) : null}
      </svg>
    </div>
  );
}

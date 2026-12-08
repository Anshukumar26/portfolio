import { forwardRef, useImperativeHandle, useRef } from 'react';

export interface OdometerHandle {
  setValue: (v: number) => void;
}

interface OdometerProps {
  integerDigits: number;
  decimalDigits?: number;
  className?: string;
}

const DIGIT_SEQUENCE = '0123456789'.split('');

const Odometer = forwardRef<OdometerHandle, OdometerProps>(
  ({ integerDigits, decimalDigits = 0, className }, ref) => {
    const trackRefs = useRef<(HTMLSpanElement | null)[]>([]);
    const totalDigits = integerDigits + decimalDigits;

    useImperativeHandle(ref, () => ({
      setValue(v: number) {
        const scaled = Math.round(Math.max(0, v) * Math.pow(10, decimalDigits));
        const str = String(scaled).padStart(totalDigits, '0').slice(-totalDigits);
        for (let i = 0; i < str.length; i++) {
          const d = parseInt(str[i], 10);
          const el = trackRefs.current[i];
          if (el) el.style.transform = `translateY(${-d * 10}%)`;
        }
      },
    }));

    return (
      <span className={`stat-value ${className ?? ''}`}>
        {Array.from({ length: integerDigits }).map((_, i) => (
          <span className="stat-digit-col" key={`int-${i}`}>
            <span
              className="stat-digit-track"
              ref={(el) => {
                trackRefs.current[i] = el;
              }}
            >
              {DIGIT_SEQUENCE.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        ))}
        {decimalDigits > 0 && (
          <>
            <span>.</span>
            {Array.from({ length: decimalDigits }).map((_, i) => (
              <span className="stat-digit-col" key={`dec-${i}`}>
                <span
                  className="stat-digit-track"
                  ref={(el) => {
                    trackRefs.current[integerDigits + i] = el;
                  }}
                >
                  {DIGIT_SEQUENCE.map((d) => (
                    <span key={d}>{d}</span>
                  ))}
                </span>
              </span>
            ))}
          </>
        )}
      </span>
    );
  },
);

Odometer.displayName = 'Odometer';
export default Odometer;

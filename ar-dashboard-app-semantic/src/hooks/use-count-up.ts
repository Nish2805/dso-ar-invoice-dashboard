import { useEffect, useRef, useState } from "react";

/**
 * Animates a numeric value from 0 (or its previous value) up to `target`
 * whenever `target` changes, using an eased rAF loop. `active` gates the
 * animation so it only starts once its KPI tile has scrolled into view.
 */
export function useCountUp(target: number, active: boolean, durationMs = 1100): number {
    const [value, setValue] = useState(0);
    const fromRef = useRef(0);
    const startedRef = useRef(false);

    useEffect(() => {
        if (!active || !Number.isFinite(target)) return;

        const from = startedRef.current ? fromRef.current : 0;
        startedRef.current = true;
        const start = performance.now();

        let frame: number;
        const tick = (now: number) => {
            const elapsed = now - start;
            const t = Math.min(1, elapsed / durationMs);
            const eased = 1 - Math.pow(1 - t, 3);
            const current = from + (target - from) * eased;
            setValue(current);
            fromRef.current = current;
            if (t < 1) {
                frame = requestAnimationFrame(tick);
            } else {
                fromRef.current = target;
                setValue(target);
            }
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [target, active, durationMs]);

    return value;
}

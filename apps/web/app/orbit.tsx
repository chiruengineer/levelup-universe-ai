import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
export default function OrbitDemo() {
  const [radius, set] = useState(1);
  const reduced = useReducedMotion();
  const period = radius ** 1.5;
  return (
    <div className="planet">
      <motion.div
        className="track"
        key={radius}
        style={{ width: radius * 45 + "%" }}
        animate={{ rotate: reduced ? 0 : 360 }}
        transition={{ duration: period * 9, repeat: Infinity, ease: "linear" }}
      >
        <i />
      </motion.div>
      <button
        type="button"
        className="switch"
        onClick={() => set(radius === 1 ? 1.4 : 1)}
        title="Switch circular orbits. With fixed central mass, period scales as radius to the power 1.5."
      >
        Change orbit · {radius}× radius · {period.toFixed(2)}× period
      </button>
    </div>
  );
}

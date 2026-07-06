import { motion } from "motion/react";
export default function Test() {
  return <motion.div dragDirectionLock dragElastic={{top: 0.5, bottom: 0, left: 0.5, right: 0.5}} />
}

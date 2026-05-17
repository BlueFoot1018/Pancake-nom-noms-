import { useState, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import normalRabbitImg from "./assets/Screenshot_2026-05-08_221555_1778249829669.png";
import laughingRabbitImg from "./assets/Screenshot_2026-05-08_221540_1778249829669.png";
import revealImg from "./assets/Screenshot_2026-05-08_221633_1778249829669.png";
import pancakeImg from "./assets/Screenshot_2026-05-08_222003_1778250012607.png";
import tableImg from "./assets/Screenshot_2026-05-08_225410_1778252225521.png";

type Phase = "idle" | "feeding" | "exploding" | "revealed";
interface GameState { level: number; phase: Phase; canFeed: boolean; }

const BASE_URL = "http://localhost:3001";
const SCALE_X: Record<number, number> = { 0: 1, 1: 2.0, 2: 3.2, 3: 4.8 };

const CONFETTI_COLORS = ["#ff6b6b", "#ffd93d", "#6bcb77", "#4d96ff", "#ff922b", "#cc5de8", "#f06595", "#20c997"];

const BURST = Array.from({ length: 60 }, (_, i) => {
  const angle = Math.random() * 360;
  const dist  = 80 + Math.random() * 180;
  const rad   = (angle * Math.PI) / 180;
  return {
    id:    i,
    tx:    Math.cos(rad) * dist,
    ty:    Math.sin(rad) * dist,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    w:     6 + Math.random() * 10,
    h:     4 + Math.random() * 8,
    rot:   Math.random() * 360,
    delay: Math.random() * 0.1,
  };
});

function useGameEngine() {
  const [state, setState] = useState<GameState>({ level: 0, phase: "idle", canFeed: true });

  const transition = useCallback(async (action: string, current: GameState): Promise<GameState> => {
    try {
      const res = await fetch(`${BASE_URL}/api/rabbit/transition`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, level: current.level, phase: current.phase }),
      });
      if (!res.ok) throw new Error();
      return await res.json();
    } catch { return current; }
  }, []);

  return { state, setState, transition };
}

export default function Home() {
  const { state, setState, transition } = useGameEngine();
  const [pancakeVisible, setPancakeVisible] = useState(false);
  const feedBtnRef = useRef<HTMLButtonElement>(null);

  const isLaughing = state.phase === "feeding";
  const isRevealed = state.phase === "revealed";
  const scaleX     = SCALE_X[state.level] ?? 1;

  const handleFeed = useCallback(async () => {
    if (!state.canFeed || state.phase !== "idle") return;
    setState((s) => ({ ...s, canFeed: false }));
    setPancakeVisible(true);

    await new Promise((r) => setTimeout(r, 850));
    const next = await transition("feed", state);
    setState(next);
    setPancakeVisible(false);

    if (next.phase === "feeding") {
      await new Promise((r) => setTimeout(r, 1000));
      const done = await transition("complete_feed", next);
      setState(done);
    } else if (next.phase === "exploding") {
      const done = await transition("complete_explode", next);
      setState(done);
    }
  }, [state, transition, setState]);

  const handleReset = useCallback(async () => {
    const reset = await transition("reset", state);
    setState(reset);
    setPancakeVisible(false);
  }, [state, transition, setState]);

  return (
    <div
      data-testid="game-root"
      className="min-h-screen flex flex-col items-center justify-center select-none overflow-hidden relative"
      style={{ backgroundColor: '#1a1a2e' }}
    >
      <button
        data-testid="btn-redo"
        onClick={handleReset}
        className="fixed top-4 left-4 text-3xl cursor-pointer bg-transparent border-none p-1 hover:scale-125 transition-transform duration-150"
        style={{ zIndex: 100 }}
        title="Restart"
      >
        🔄
      </button>
      <div className="relative w-[640px]" data-testid="scene">
        <img src={tableImg} alt="table" className="w-full" draggable={false} />
        {!isRevealed && (
          <div data-testid="rabbit-container" className="absolute" style={{ right: "2%", top: "3%", zIndex: 10 }}>
            <img
              key={`${isLaughing ? "l" : "n"}-${state.level}`}
              src={isLaughing ? laughingRabbitImg : normalRabbitImg}
              alt={isLaughing ? "Laughing rabbit" : "Normal rabbit"}
              data-testid={isLaughing ? "img-laughing" : "img-normal"}
              className="w-48 object-contain drop-shadow-xl"
              style={{ transformOrigin: "right bottom", transform: `scaleX(${scaleX})` }}
            />
          </div>
        )}
        <AnimatePresence>
          {pancakeVisible && (
            <motion.img src={pancakeImg} alt="pancake" data-testid="pancake-sliding"
              initial={{ x: 0, opacity: 1 }}
              animate={{ x: 400, opacity: 1 }}
              exit={{ opacity: 0, scale: 0.5 }}
              transition={{ duration: 0.8, ease: "easeIn" }}
              className="absolute w-14 h-14 object-cover rounded-full pointer-events-none"
              style={{ left: "6%", top: "14%", zIndex: 15 }}
            />
          )}
        </AnimatePresence>
        <AnimatePresence>
          {isRevealed && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.05 }}
              data-testid="reveal-container"
              className="absolute flex flex-col items-center"
              style={{ zIndex: 30, right: "2%", top: "3%" }}
            >
              {BURST.map((p) => (
                <motion.div
                  key={p.id}
                  initial={{ x: 0, y: 0, opacity: 1, rotate: p.rot }}
                  animate={{ x: p.tx, y: p.ty, opacity: 0, rotate: p.rot + 300 }}
                  transition={{ duration: 0.5, delay: p.delay, ease: "easeOut" }}
                  style={{
                    position: "absolute",
                    width: p.w,
                    height: p.h,
                    backgroundColor: p.color,
                    borderRadius: 2,
                    zIndex: 35,
                    pointerEvents: "none",
                  }}
                />
              ))}
              <img src={revealImg} alt="Surprise!" data-testid="reveal-image" className="w-80 drop-shadow-2xl" />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {!isRevealed && (
        <div className="mt-6">
          <motion.button
            ref={feedBtnRef}
            data-testid="btn-feed"
            onClick={handleFeed}
            disabled={!state.canFeed || state.phase !== "idle"}
            whileHover={state.canFeed && state.phase === "idle" ? { scale: 1.1 } : {}}
            whileTap={state.canFeed && state.phase === "idle" ? { scale: 0.94 } : {}}
            className={`w-16 h-16 rounded-full overflow-hidden transition-opacity duration-200
              ${state.canFeed && state.phase === "idle" ? "cursor-pointer" : "opacity-50 cursor-not-allowed"}`}
          >
            <img src={pancakeImg} alt="Feed" className="w-full h-full object-cover" />
          </motion.button>
        </div>
      )}
    </div>
  );
}
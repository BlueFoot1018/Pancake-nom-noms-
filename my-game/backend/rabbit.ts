import { Router } from "express";
import { execFile } from "child_process";
import path from "path";

const router = Router();
const ENGINE_PATH = path.resolve(process.cwd(), "../game_engine/rabbit_game");
const VALID_ACTIONS = new Set(["feed", "complete_feed", "complete_explode", "reset"]);
const VALID_PHASES  = new Set(["idle", "feeding", "exploding", "revealed"]);

type TransitionResult = { level: number; phase: string; canFeed: boolean; };

function runEngine(action: string, level: number, phase: string): Promise<TransitionResult> {
  return new Promise((resolve, reject) => {
    execFile(ENGINE_PATH, [action, String(level), phase], { timeout: 2000 }, (err, stdout) => {
      if (err) return reject(err);
      try { resolve(JSON.parse(stdout.trim()) as TransitionResult); }
      catch { reject(new Error("Invalid engine output")); }
    });
  });
}

router.post("/api/rabbit/transition", async (req, res) => {
  const { action, level, phase } = req.body as { action: unknown; level: unknown; phase: unknown; };
  if (
    typeof action !== "string" || !VALID_ACTIONS.has(action) ||
    typeof level  !== "number" || !Number.isInteger(level) || level < 0 || level > 3 ||
    typeof phase  !== "string" || !VALID_PHASES.has(phase)
  ) { res.status(400).json({ error: "Invalid request body" }); return; }

  try {
    res.json(await runEngine(action, level, phase));
  } catch (err) {
    console.error({ err }, "Game engine error");
    res.status(500).json({ error: "Game engine error" });
  }
});

export default router;
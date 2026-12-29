import type { NextApiRequest, NextApiResponse } from "next";
import { apiUser } from "@/lib/auth";
import { replaceSlots } from "@/lib/db";

// Body parsing is off so the Excel file passes through untouched; JSON bodies are read by hand below.
export const config = { api: { bodyParser: false } };

const BASE = process.env.SCHEDULER_URL ?? "http://localhost:8000";
const ROUTES: Record<string, [string, string]> = {
  generate: ["POST", "/generate"], substitute: ["POST", "/substitute"],
  conducted: ["POST", "/conducted"], lagging: ["GET", "/lagging"],
};

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = await apiUser(req, res, "admin");
  if (!user) return;

  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const raw = Buffer.concat(chunks);
  const json = () => { try { return JSON.parse(raw.toString() || "{}"); } catch { return {}; } };

  const action = String(req.query.action ?? "");
  try {
    if (action === "upload") { // the Excel file, sent as it is to Python
      const r = await fetch(`${BASE}/generate-from-excel?semesters=${encodeURIComponent(String(req.query.semesters ?? ""))}`, {
        method: "POST",
        headers: { "Content-Type": "application/octet-stream" },
        body: raw as unknown as BodyInit,
      });
      return res.status(r.status).json(await r.json());
    }
    if (action === "apply") { // the admin accepted the suggested timetable
      const slots = json().slots ?? [];
      await replaceSlots(user.department, [...new Set<number>(slots.map((s: { semester: number }) => s.semester))], slots);
      return res.json({ saved: slots.length });
    }
    const route = ROUTES[action];
    if (!route) return res.status(404).json({ error: "Unknown action." });
    let path = route[1], body: string | undefined;
    if (route[0] === "POST") {
      let data = json();
      if (action === "generate" && !Object.keys(data).length) // empty body: use the sample data
        data = await (await fetch(`${BASE}/sample`)).json();
      body = JSON.stringify(data);
    } else {
      const { action: _a, ...rest } = req.query;
      path += "?" + new URLSearchParams(rest as Record<string, string>).toString();
    }
    const r = await fetch(BASE + path, { method: route[0], headers: { "Content-Type": "application/json" }, body });
    return res.status(r.status).json(await r.json());
  } catch {
    return res.status(502).json({ error: "The scheduler service isn't running. Start it with uvicorn." });
  }
}
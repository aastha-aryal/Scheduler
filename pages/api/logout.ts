import type { NextApiRequest, NextApiResponse } from "next";
import { endSession } from "@/lib/auth";

export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  endSession(res);
  res.json({ redirect: "/login" });
}

import type { NextApiRequest, NextApiResponse } from "next";
import { apiUser } from "@/lib/auth";
import { listTeachers } from "@/lib/db";

// Admin only: teachers in the HOD's department, for the "Teacher" dropdown.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const user = await apiUser(req, res, "admin");
  if (!user) return;
  res.json(await listTeachers(user.department));
}

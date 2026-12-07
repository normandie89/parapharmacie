import "server-only";
import { db } from "./db";
import { clientIp } from "./rate-limit";

const YEAR = 365 * 24 * 60 * 60 * 1000;

/** Records a back-office action (Admin > Journal d'activité). Never blocks the action. */
export async function audit(user: { id: string; name: string }, action: string, link?: string | null) {
  try {
    await db.auditLog.create({
      data: { userId: user.id, userName: user.name, action: action.slice(0, 500), link: link ?? null, ip: await clientIp() },
    });
    // Old entries are removed now and then
    if (Math.random() < 0.02) await db.auditLog.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - YEAR) } } });
  } catch (e) {
    console.error("Audit log failed:", e);
  }
}

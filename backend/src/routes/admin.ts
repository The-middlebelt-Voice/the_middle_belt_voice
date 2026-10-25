import "../models/index.js";
import { Router } from "express";
import { createAdminAuditRouter } from "./admin-audit.js";
import { createAdminAuthRouter } from "./admin-auth.js";

export function createAdminRouter(): Router {
  const router = Router();

  router.use("/auth", createAdminAuthRouter());
  router.use("/audit-logs", createAdminAuditRouter());

  return router;
}

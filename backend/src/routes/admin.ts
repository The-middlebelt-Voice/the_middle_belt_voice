import "../models/index.js";
import { Router } from "express";
import { createAdminAuditRouter } from "./admin-audit.js";
import {
  createAdminAuthRouter,
  type AdminAuthRouterOptions,
} from "./admin-auth.js";

export type AdminRouterOptions = AdminAuthRouterOptions;

export function createAdminRouter(
  options: AdminRouterOptions = {},
): Router {
  const router = Router();

  router.use("/auth", createAdminAuthRouter(options));
  router.use("/audit-logs", createAdminAuditRouter());

  return router;
}

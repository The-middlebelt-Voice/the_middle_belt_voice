import type { AdminSession } from "../models/admin-session.js";
import type { AdminUser } from "../models/admin-user.js";
import type { Role } from "../models/role.js";
import type { Permission } from "./permissions.js";

export interface AuthenticatedAdmin {
  session: AdminSession;
  user: AdminUser;
  role: Role;
  permissions: readonly Permission[];
}

export interface PublicAdminUser {
  id: string;
  email: string;
  displayName: string;
  profileImageUrl?: string | null;
  role: {
    id: string;
    name: string;
  };
}

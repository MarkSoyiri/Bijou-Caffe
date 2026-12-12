export type AppRole = "CUSTOMER" | "ADMIN" | "MANAGER" | "KITCHEN_STAFF" | "RIDER";

export type StaffWorkspace = "admin" | "manager" | "kitchen" | "rider";

export const WORKSPACE_META: Record<StaffWorkspace, { label: string; loginPath: string; dashboardPath: string; description: string; roles: AppRole[] }> = {
  admin: {
    label: "Admin",
    loginPath: "/admin/login",
    dashboardPath: "/admin/dashboard",
    description: "Business operations, orders, settings, and team management.",
    roles: ["ADMIN"],
  },
  manager: {
    label: "Manager",
    loginPath: "/manager/login",
    dashboardPath: "/admin/dashboard",
    description: "Operations oversight, orders, menu, and daily management.",
    roles: ["MANAGER"],
  },
  kitchen: {
    label: "Kitchen",
    loginPath: "/kitchen/login",
    dashboardPath: "/admin/kitchen",
    description: "Kitchen order board and preparation workflow.",
    roles: ["KITCHEN_STAFF"],
  },
  rider: {
    label: "Rider",
    loginPath: "/rider/login",
    dashboardPath: "/rider/dashboard",
    description: "Delivery assignments, status updates, and route details.",
    roles: ["RIDER"],
  },
};

export function workspaceForRole(role: string | null | undefined): StaffWorkspace | null {
  switch (role) {
    case "ADMIN": return "admin";
    case "MANAGER": return "manager";
    case "KITCHEN_STAFF": return "kitchen";
    case "RIDER": return "rider";
    default: return null;
  }
}

export function dashboardForRole(role: string | null | undefined): string {
  switch (role) {
    case "ADMIN":
    case "MANAGER":
      return "/admin/dashboard";
    case "KITCHEN_STAFF":
      return "/admin/kitchen";
    case "RIDER":
      return "/rider/dashboard";
    case "CUSTOMER":
      return "/account";
    default:
      return "/";
  }
}

export function loginForRole(role: string | null | undefined): string {
  const ws = workspaceForRole(role);
  return ws ? WORKSPACE_META[ws].loginPath : "/login";
}

export function roleLabel(role: string | null | undefined): string {
  switch (role) {
    case "ADMIN": return "Admin";
    case "MANAGER": return "Manager";
    case "KITCHEN_STAFF": return "Kitchen Staff";
    case "RIDER": return "Rider";
    case "CUSTOMER": return "Customer";
    default: return "Staff";
  }
}

export function workspaceLabel(workspace: StaffWorkspace): string {
  return WORKSPACE_META[workspace].label;
}

export function allowedRolesForWorkspace(workspace: StaffWorkspace): AppRole[] {
  // Admin portal technically allows ADMIN/MANAGER/KITCHEN_STAFF; manager/kitchen pages are role-filtered.
  // Workspace-specific login pages should accept the intended role for recovery messaging,
  // but we redirect any authenticated staff to their own correct workspace.
  if (workspace === "admin") return ["ADMIN", "MANAGER", "KITCHEN_STAFF"];
  if (workspace === "manager") return ["ADMIN", "MANAGER"];
  if (workspace === "kitchen") return ["KITCHEN_STAFF", "ADMIN", "MANAGER"];
  return ["RIDER"];
}

export function isRoleAllowedInWorkspace(role: string | null | undefined, workspace: StaffWorkspace): boolean {
  if (!role) return false;
  return allowedRolesForWorkspace(workspace).includes(role as AppRole);
}

export function isStaffPortalRole(role: string | null | undefined): boolean {
  return role === "ADMIN" || role === "MANAGER" || role === "KITCHEN_STAFF";
}

export function roleHomePath(role: string | null | undefined): string {
  return dashboardForRole(role);
}

export function friendlyAuthError(err: unknown, fallback = "Sign-in failed. Please try again."): string {
  const anyErr = err as any;
  const code = String(anyErr?.code || "");
  const message = String(anyErr?.message || "");

  if (code === "AUTH_INVALID_CREDENTIALS" || /invalid email or password/i.test(message)) {
    return "Incorrect email or password. Please try again.";
  }
  if (code === "ACCOUNT_INACTIVE" || /account is not active|inactive/i.test(message)) {
    return "Your account is currently inactive. Please contact an administrator.";
  }
  if (code === "AUTH_FORBIDDEN" || /do not have permission|not authorized|forbidden/i.test(message)) {
    return "You don't have permission to access this workspace.";
  }
  return message || fallback;
}

export function safeNextPath(value: string | null) {
  if (!value) return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (/[\\\u0000-\u001F\u007F]/.test(value)) return null;
  return value;
}

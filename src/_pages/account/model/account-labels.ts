import type { UserRole, UserStatus } from "@/shared/api";

export const roleLabels: Record<UserRole, string> = {
  super_admin: "Super admin",
  head: "Rahbar",
  manager: "Menejer",
  developer: "Dasturchi",
  accountant: "Buxgalter",
};

export const statusLabels: Record<UserStatus, string> = {
  active: "Faol",
  inactive: "Nofaol",
};

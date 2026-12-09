/**
 * Uzbek names for permission keys and their groups (handoff §5). The backend sends English
 * descriptions; a key not listed here (added on the backend later) falls back to that text.
 */
const groupLabels: Record<string, string> = {
  users: "Xodimlar",
  roles: "Rollar",
  clients: "Mijozlar",
  projects: "Loyihalar",
  services: "Xizmatlar",
  orders: "Buyurtmalar",
  change_requests: "Oʻzgartirish soʻrovlari",
  deliveries: "Ish topshirish",
  tasks: "Kunlik vazifalar",
  transactions: "Tranzaksiyalar",
  payment_schedule: "Toʻlov jadvali",
  shares: "Ulushlar",
  earnings: "Daromad va balans",
  reports: "Hisobotlar",
  audit_logs: "Audit jurnali",
  settings: "Sozlamalar",
};

const permissionLabels: Record<string, string> = {
  "users.read": "Xodimlarni koʻrish",
  "users.create": "Xodim qoʻshish",
  "users.update": "Xodimlarni tahrirlash va bloklash",
  "users.archive": "Xodimlarni arxivlash",
  "users.hard_delete": "Xodimlarni butunlay oʻchirish",
  "users.manage_access": "Xodimlarga rol va ruxsat berish",
  "users.manage_credentials": "Xodimlarning saytga kirish loginini boshqarish",

  "roles.read": "Rollar va ularning ruxsatlarini koʻrish",
  "roles.create": "Rol yaratish",
  "roles.update": "Rollar va ularning ruxsatlarini tahrirlash",
  "roles.archive": "Rollarni arxivlash",
  "roles.hard_delete": "Rollarni butunlay oʻchirish",

  "clients.read": "Mijozlarni koʻrish",
  "clients.create": "Mijoz qoʻshish",
  "clients.update": "Mijozlarni tahrirlash",
  "clients.archive": "Mijozlarni arxivlash",
  "clients.hard_delete": "Mijozlarni butunlay oʻchirish",

  "projects.read": "Mijoz loyihalarini koʻrish",
  "projects.create": "Loyiha qoʻshish",
  "projects.update": "Loyihalarni tahrirlash",
  "projects.archive": "Loyihalarni arxivlash",
  "projects.hard_delete": "Loyihalarni butunlay oʻchirish",
  "projects.manage_statuses": "Loyiha statuslarini boshqarish",

  "services.read": "Xizmatlar katalogi va kategoriyalarini koʻrish",
  "services.create": "Xizmat qoʻshish",
  "services.update": "Xizmatlarni tahrirlash",
  "services.archive": "Xizmatlarni arxivlash va tiklash",
  "services.hard_delete": "Xizmat va kategoriyalarni butunlay oʻchirish",
  "services.manage_categories": "Xizmat kategoriyalarini boshqarish",

  "orders.read.all": "Barcha buyurtmalarni koʻrish",
  "orders.read.own": "Oʻzi ishlayotgan, boshqaradigan yoki sotgan buyurtmalarni koʻrish",
  "orders.read_amounts": "Buyurtma summalarini koʻrish",
  "orders.create": "Buyurtma yaratish",
  "orders.update": "Buyurtmalarni tahrirlash",
  "orders.assign": "Buyurtma jamoasini tuzish",
  "orders.archive": "Buyurtmalarni arxivlash",
  "orders.hard_delete": "Buyurtmalarni butunlay oʻchirish",
  "orders.manage_parts": "Buyurtma qismlarini boshqarish",
  "orders.revert_status": "Buyurtmani oldingi holatga qaytarish (sabab bilan)",

  "change_requests.read.all": "Barcha oʻzgartirish soʻrovlarini koʻrish",
  "change_requests.read.own": "Oʻziga biriktirilgan yoki oʻzi boshqaradigan soʻrovlarni koʻrish",
  "change_requests.create": "Oʻzgartirish soʻrovi yaratish",
  "change_requests.update": "Soʻrovlarni tahrirlash",
  "change_requests.assign": "Soʻrovni dasturchiga biriktirish",
  "change_requests.update_own_status":
    "Oʻziga biriktirilgan soʻrovni “Jarayonda” yoki “Bajarildi” deb belgilash",
  "change_requests.archive": "Soʻrovlarni arxivlash",
  "change_requests.hard_delete": "Soʻrovlarni butunlay oʻchirish",

  "deliveries.create.all": "Istalgan dasturchi ishini topshirilgan deb belgilash",
  "deliveries.create.own": "Oʻz ishini topshirish («Modul topshirildi»)",
  "deliveries.review": "Topshirilgan ishni qabul qilish yoki qaytarish",

  "tasks.read.all": "Barcha xodimlarning vazifa va kunlik hisobotlarini koʻrish",
  "tasks.read.own": "Oʻz vazifalarini koʻrish",
  "tasks.create.all": "Istalgan xodimga vazifa qoʻshish",
  "tasks.create.own": "Oʻziga vazifa qoʻshish",
  "tasks.update.all": "Istalgan xodim vazifasini tahrirlash",
  "tasks.update.own": "Oʻz vazifalarini tahrirlash",
  "tasks.archive.all": "Istalgan xodim vazifasini arxivlash",
  "tasks.archive.own": "Oʻz vazifalarini arxivlash",
  "tasks.hard_delete": "Vazifalarni butunlay oʻchirish",
  "tasks.comment": "Kunlik hisobotlarga izoh yozish",

  "transactions.read.all": "Barcha tranzaksiyalarni koʻrish",
  "transactions.read.own": "Oʻzi kiritgan yoki oʻz buyurtmalaridagi tranzaksiyalarni koʻrish",
  "transactions.create": "Kirim va xarajat kiritish (qoralama)",
  "transactions.update": "Qoralama tranzaksiyalarni tahrirlash",
  "transactions.archive": "Qoralama tranzaksiyalarni arxivlash",
  "transactions.hard_delete": "Qoralama tranzaksiyalarni butunlay oʻchirish",
  "transactions.approve": "Tranzaksiyalarni tasdiqlash (keyin oʻzgarmaydi)",
  "transactions.reverse": "Tasdiqlangan toʻlovni qaytarish",
  "transactions.payout": "Xodimlarga toʻlovni qayd etish",

  "payment_schedule.read": "Kutilayotgan toʻlovlarni koʻrish",
  "payment_schedule.create": "Kutilayotgan toʻlovni rejalashtirish",
  "payment_schedule.update": "Kutilayotgan toʻlovlarni tahrirlash",
  "payment_schedule.archive": "Kutilayotgan toʻlovlarni arxivlash",
  "payment_schedule.hard_delete": "Kutilayotgan toʻlovlarni butunlay oʻchirish",

  "shares.read": "Xodim va buyurtma ulushlarini koʻrish",
  "shares.manage": "Xodim va buyurtma ulushlarini belgilash",

  "earnings.read.all": "Barcha xodimlarning ulush, toʻlov va balansini koʻrish",
  "earnings.read.own": "Oʻz ulushi, toʻlovlari va balansini koʻrish",

  "reports.company": "Kompaniya moliyaviy hisobotlarini koʻrish",
  "reports.employees": "Xodimlar faoliyati hisobotlarini koʻrish",
  "reports.export": "Hisobotlarni Excel / PDF ga yuklab olish",

  "audit_logs.read": "Audit jurnalini koʻrish",

  "settings.read": "Tizim sozlamalarini koʻrish",
  "settings.update": "Tizim sozlamalarini oʻzgartirish",
};

/** Uzbek name of a permission; else the backend's description, else the key itself. */
export function getPermissionLabel(key: string, description?: string | null): string {
  return permissionLabels[key] ?? description ?? key;
}

/** Uzbek name of a permission group ("users" → "Xodimlar"). */
export function getPermissionGroupLabel(resource: string): string {
  return groupLabels[resource] ?? resource;
}

/** Groups in the order of the admin panel sections; unknown groups go last. */
const groupOrder = Object.keys(groupLabels);

export function comparePermissionGroups(a: string, b: string): number {
  const rank = (resource: string) => {
    const index = groupOrder.indexOf(resource);
    return index === -1 ? groupOrder.length : index;
  };
  return rank(a) - rank(b) || a.localeCompare(b);
}

// ── Levels: read / write / delete ────────────────────────────────────────────

/** How much a permission lets someone do: look, change, or remove. */
export type PermissionLevel = "read" | "write" | "delete";

export const PERMISSION_LEVELS: readonly PermissionLevel[] = ["read", "write", "delete"];

export const permissionLevelLabels: Record<PermissionLevel, string> = {
  read: "Koʻrish",
  write: "Oʻzgartirish",
  delete: "Oʻchirish",
};

/** Resources whose every permission only shows data (reports, logs, earnings). */
const readOnlyResources = new Set(["reports", "audit_logs", "earnings"]);

/** `orders.read.all` → `read.all`. */
function actionOf(key: string): string {
  return key.slice(key.indexOf(".") + 1);
}

/** Archive and hard delete remove things; reading and reports show them; the rest change them. */
export function getPermissionLevel(key: string): PermissionLevel {
  const action = actionOf(key);
  if (action.startsWith("archive") || action === "hard_delete") return "delete";
  if (action.startsWith("read") || readOnlyResources.has(key.slice(0, key.indexOf(".")))) {
    return "read";
  }
  return "write";
}

/** Short names for use inside a group, where the group already names the thing. */
const shortActionLabels: Record<string, string> = {
  read: "Koʻrish",
  "read.all": "Hammasini koʻrish",
  "read.own": "Faqat oʻzinikini koʻrish",
  create: "Qoʻshish",
  update: "Tahrirlash",
  "update.all": "Istalganini tahrirlash",
  "update.own": "Oʻzinikini tahrirlash",
  archive: "Arxivlash",
  "archive.all": "Istalganini arxivlash",
  "archive.own": "Oʻzinikini arxivlash",
  hard_delete: "Butunlay oʻchirish",
  assign: "Dasturchi biriktirish",
  approve: "Tasdiqlash",
  reverse: "Toʻlovni qaytarish",
  payout: "Xodimga toʻlovni qayd etish",
  comment: "Hisobotlarga izoh yozish",
  review: "Qabul qilish yoki qaytarish",
};

const shortKeyLabels: Record<string, string> = {
  "users.update": "Tahrirlash va bloklash",
  "users.manage_access": "Rol va ruxsat berish",
  "users.manage_credentials": "Saytga kirish loginini boshqarish",
  "services.manage_categories": "Kategoriyalarni boshqarish",
  "orders.read_amounts": "Summalarni koʻrish",
  "orders.manage_parts": "Qismlarni boshqarish (Backend, Frontend…)",
  "orders.revert_status": "Oldingi holatga qaytarish (sabab bilan)",
  "change_requests.update_own_status": "Oʻz soʻrovini boshlash va bajarildi deb belgilash",
  "shares.manage": "Belgilash",
  "tasks.create.all": "Istalgan xodimga qoʻshish",
  "tasks.create.own": "Oʻziga qoʻshish",
  "deliveries.create.all": "Istalgan dasturchi ishini topshirish",
  "deliveries.create.own": "Oʻz ishini topshirish",
  "transactions.create": "Kirim va xarajat kiritish",
  "reports.company": "Kompaniya moliyaviy hisobotlari",
  "reports.employees": "Xodimlar faoliyati hisobotlari",
  "reports.export": "Excel / PDF ga yuklab olish",
  "earnings.read.all": "Barcha xodimlarniki",
  "earnings.read.own": "Faqat oʻziniki",
};

/** Short label of a permission inside its group; the full label when there is none. */
export function getPermissionShortLabel(key: string, description?: string | null): string {
  return shortKeyLabels[key] ?? shortActionLabels[actionOf(key)] ?? getPermissionLabel(key, description);
}

/** Order inside a level: all before own, create before update, archive before hard delete. */
const actionOrder = [
  "read", "read.all", "read.own", "company", "employees", "export",
  "create", "create.all", "create.own", "update", "update.all", "update.own", "update_own_status",
  "assign", "review", "comment", "approve", "reverse", "payout",
  "manage_access", "manage_credentials", "manage_statuses", "manage_categories",
  "manage_parts", "revert_status", "manage",
  "archive", "archive.all", "archive.own", "hard_delete",
];

export function comparePermissionKeys(a: string, b: string): number {
  const rank = (key: string) => {
    const index = actionOrder.indexOf(actionOf(key));
    return index === -1 ? actionOrder.length : index;
  };
  return rank(a) - rank(b) || a.localeCompare(b);
}

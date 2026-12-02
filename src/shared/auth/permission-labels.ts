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
  share_rules: "Ulush qoidalari",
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

  "services.read": "Xizmatlar katalogini koʻrish",
  "services.create": "Xizmat qoʻshish",
  "services.update": "Xizmatlarni tahrirlash",
  "services.archive": "Xizmatlarni arxivlash",
  "services.hard_delete": "Xizmatlarni butunlay oʻchirish",

  "orders.read.all": "Barcha buyurtmalarni koʻrish",
  "orders.read.own": "Oʻziga biriktirilgan buyurtmalarni koʻrish",
  "orders.create": "Buyurtma yaratish",
  "orders.update": "Buyurtmalarni tahrirlash",
  "orders.assign": "Buyurtmaga dasturchi biriktirish",
  "orders.archive": "Buyurtmalarni arxivlash",
  "orders.hard_delete": "Buyurtmalarni butunlay oʻchirish",

  "change_requests.read.all": "Barcha oʻzgartirish soʻrovlarini koʻrish",
  "change_requests.read.own": "Oʻziga biriktirilgan soʻrovlarni koʻrish",
  "change_requests.create": "Oʻzgartirish soʻrovi yaratish",
  "change_requests.update": "Soʻrovlarni tahrirlash",
  "change_requests.assign": "Soʻrovni dasturchiga biriktirish",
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
  "transactions.reverse": "Tasdiqlangan tranzaksiyani storno bilan tuzatish",
  "transactions.payout": "Xodimlarga toʻlovni qayd etish",

  "payment_schedule.read": "Kutilayotgan toʻlovlarni koʻrish",
  "payment_schedule.create": "Kutilayotgan toʻlovni rejalashtirish",
  "payment_schedule.update": "Kutilayotgan toʻlovlarni tahrirlash",
  "payment_schedule.archive": "Kutilayotgan toʻlovlarni arxivlash",
  "payment_schedule.hard_delete": "Kutilayotgan toʻlovlarni butunlay oʻchirish",

  "share_rules.read": "Ulush qoidalarini koʻrish",
  "share_rules.create": "Ulush qoidasi yaratish",
  "share_rules.update": "Ulush qoidalarini tahrirlash",
  "share_rules.archive": "Ulush qoidalarini arxivlash",
  "share_rules.hard_delete": "Ulush qoidalarini butunlay oʻchirish",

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

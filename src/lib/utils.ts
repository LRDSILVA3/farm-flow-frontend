import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export const formatPhoneNumber = (phone: string) => {
  if (!phone) {
    return "";
  }
  const cleaned = phone.replace(/\D/g, "");
  if (cleaned.length === 11) {
    return cleaned.replace(/(\d{2})(\d{5})(\d{4})/, "($1) $2-$3");
  }
  if (cleaned.length === 10) {
    return cleaned.replace(/(\d{2})(\d{4})(\d{4})/, "($1) $2-$3");
  }
  return phone;
};

export const formatCPF = (cpf: string) => {
  if (!cpf) {
    return "";
  }
  const cleaned = cpf.replace(/\D/g, "");
  if (cleaned.length === 11) {
    return cleaned.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
  }
  return cpf;
};

export const generateUUID = (): string => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    try {
      return crypto.randomUUID();
    } catch {}
  }
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    try {
      return (([1e7] as any) + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, (c: any) =>
        (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)
      );
    } catch {}
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
};

/** Returns YYYY-MM-DD in the user's local timezone (avoids UTC day rollover). */
export const getLocalDateISO = (date: Date = new Date()): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const formatCurrencyBRL = (value: number): string => {
  const num = Number(value) || 0;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(num);
};

export const formatDateBR = (value: string | null | undefined): string => {
  if (!value) return "-";
  const str = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    const [y, m, d] = str.slice(0, 10).split("-");
    return `${d}/${m}/${y}`;
  }
  return str;
};

export const DEFAULT_LABORATORIES = [
  { id: "1", name: "Laboratório Solo Forte" },
  { id: "2", name: "Laboratório AgroAnálises" },
  { id: "3", name: "IBRA Análises de Solo" },
  { id: "4", name: "Laboratório Coodetec" },
];

/** Extracts active laboratory entries from `/collaborators`, falling back to defaults when none are registered yet. */
export const getLaboratoriesFromCollaborators = (
  collaborators: any[]
): Array<{ id: string; name: string }> => {
  if (!Array.isArray(collaborators)) return DEFAULT_LABORATORIES;
  const labs = collaborators
    .filter((c) => {
      if (!c?.name || c.status === "Inativo") return false;
      const role = String(c.role || "").toLowerCase();
      const name = String(c.name || "").toLowerCase();
      return (
        role.includes("laborat") ||
        role.includes("lab") ||
        name.includes("laborat") ||
        name.includes("ibra")
      );
    })
    .map((c) => ({ id: String(c.id), name: String(c.name) }));
  return labs.length > 0 ? labs : DEFAULT_LABORATORIES;
};


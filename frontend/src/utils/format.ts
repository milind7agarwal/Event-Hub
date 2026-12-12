export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD'
  }).format(amount);
}

export function formatEventDate(isoString: string): string {
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  }).format(new Date(isoString));
}

export function toDatetimeLocalValue(isoString: string): string {
  const date = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export const CATEGORY_STYLES: Record<string, { badge: string; accent: string }> = {
  concert: {
    badge: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    accent: 'from-fuchsia-600 to-indigo-600'
  },
  conference: {
    badge: 'bg-sky-50 text-sky-700 border-sky-200',
    accent: 'from-sky-600 to-cyan-600'
  },
  sports: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    accent: 'from-emerald-600 to-teal-600'
  },
  theatre: {
    badge: 'bg-amber-50 text-amber-700 border-amber-200',
    accent: 'from-amber-500 to-orange-600'
  },
  other: {
    badge: 'bg-slate-100 text-slate-700 border-slate-200',
    accent: 'from-slate-600 to-slate-800'
  }
};

export function getCategoryStyle(category: string) {
  return CATEGORY_STYLES[category.toLowerCase()] ?? CATEGORY_STYLES.other;
}

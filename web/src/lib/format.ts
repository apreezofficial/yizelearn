// One way to show dates and codes across the site: "15 Dec 2026", "Not started".
export const formatDate = (value: string | Date) => new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'short', year: 'numeric'}).format(new Date(value));
export const formatDateTime = (value: string | Date) => new Intl.DateTimeFormat('en-GB', {day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit'}).format(new Date(value));
export const words = (code: string) => { const text = code.replaceAll('_', ' '); return text.charAt(0).toUpperCase() + text.slice(1); };
export const languageName = (code: string) => { try { return new Intl.DisplayNames(['en'], {type: 'language'}).of(code) ?? code; } catch { return code; } };

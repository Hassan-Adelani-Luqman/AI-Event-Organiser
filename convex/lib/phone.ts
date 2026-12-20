// Rwandan mobile numbers: 07X XXX XXXX locally, +250 7XX XXX XXX
// internationally. Shared with the app; keep free of imports.

/** Normalise to "+2507XXXXXXXX", or null if it isn't a Rwandan mobile number. */
export function normalizeRwandanPhone(input: string): string | null {
  const compact = input.replace(/[\s\-().]/g, "");
  const match =
    /^\+250(7\d{8})$/.exec(compact) ??
    /^250(7\d{8})$/.exec(compact) ??
    /^0(7\d{8})$/.exec(compact) ??
    /^(7\d{8})$/.exec(compact);
  return match ? `+250${match[1]}` : null;
}

/** "+250788123456" → "+250 788 123 456". */
export function formatRwandanPhone(phone: string): string {
  const match = /^\+250(\d{3})(\d{3})(\d{3})$/.exec(phone);
  return match ? `+250 ${match[1]} ${match[2]} ${match[3]}` : phone;
}

/** "+250788123456" → "0788 123 456", the way it's written locally. */
export function formatRwandanPhoneLocal(phone: string): string {
  const match = /^\+250(\d{3})(\d{3})(\d{3})$/.exec(phone);
  return match ? `0${match[1]} ${match[2]} ${match[3]}` : phone;
}

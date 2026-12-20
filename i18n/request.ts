import { getRequestConfig } from "next-intl/server";

// One language for now. Adding Kinyarwanda means a messages/rw.json and
// choosing the locale here (for example from a cookie or the browser).
export const defaultLocale = "en";

export default getRequestConfig(async () => {
  const locale = defaultLocale;
  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
    timeZone: "Africa/Kigali",
  };
});

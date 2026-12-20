/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as ai from "../ai.js";
import type * as dashboard from "../dashboard.js";
import type * as emailDelivery from "../emailDelivery.js";
import type * as emails from "../emails.js";
import type * as events from "../events.js";
import type * as explore from "../explore.js";
import type * as images from "../images.js";
import type * as lib_aiEvent from "../lib/aiEvent.js";
import type * as lib_auth from "../lib/auth.js";
import type * as lib_constants from "../lib/constants.js";
import type * as lib_email from "../lib/email.js";
import type * as lib_emailTemplates from "../lib/emailTemplates.js";
import type * as lib_eventTime from "../lib/eventTime.js";
import type * as lib_ics from "../lib/ics.js";
import type * as lib_locations from "../lib/locations.js";
import type * as lib_phone from "../lib/phone.js";
import type * as lib_rateLimit from "../lib/rateLimit.js";
import type * as lib_region from "../lib/region.js";
import type * as lib_tickets from "../lib/tickets.js";
import type * as lib_validation from "../lib/validation.js";
import type * as registrations from "../registrations.js";
import type * as reminders from "../reminders.js";
import type * as search from "../search.js";
import type * as seed from "../seed.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  ai: typeof ai;
  dashboard: typeof dashboard;
  emailDelivery: typeof emailDelivery;
  emails: typeof emails;
  events: typeof events;
  explore: typeof explore;
  images: typeof images;
  "lib/aiEvent": typeof lib_aiEvent;
  "lib/auth": typeof lib_auth;
  "lib/constants": typeof lib_constants;
  "lib/email": typeof lib_email;
  "lib/emailTemplates": typeof lib_emailTemplates;
  "lib/eventTime": typeof lib_eventTime;
  "lib/ics": typeof lib_ics;
  "lib/locations": typeof lib_locations;
  "lib/phone": typeof lib_phone;
  "lib/rateLimit": typeof lib_rateLimit;
  "lib/region": typeof lib_region;
  "lib/tickets": typeof lib_tickets;
  "lib/validation": typeof lib_validation;
  registrations: typeof registrations;
  reminders: typeof reminders;
  search: typeof search;
  seed: typeof seed;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};

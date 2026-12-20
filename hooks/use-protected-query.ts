import { useConvexAuth, useQuery } from "convex/react";
import type { OptionalRestArgsOrSkip } from "convex/react";
import type { FunctionReference } from "convex/server";

/**
 * useQuery for queries that need the signed-in user. Right after a page
 * loads, Convex hasn't received the Clerk token yet; querying then runs
 * the function signed out (and could throw), so wait for auth instead.
 * Returns undefined while waiting, like a loading query.
 */
export function useProtectedQuery<Query extends FunctionReference<"query">>(
  query: Query,
  ...args: OptionalRestArgsOrSkip<Query>
) {
  const { isAuthenticated } = useConvexAuth();
  const skip = ["skip"] as unknown as OptionalRestArgsOrSkip<Query>;
  return useQuery(query, ...(isAuthenticated ? args : skip));
}

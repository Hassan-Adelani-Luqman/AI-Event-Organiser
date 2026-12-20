import { useMutation } from "convex/react";
import type { FunctionReference, OptionalRestArgs } from "convex/server";
import { useCallback, useState } from "react";

/**
 * useMutation plus a pending flag. Errors are thrown to the caller, which
 * decides what to tell the user (see getErrorMessage).
 */
export function useMutationState<Mutation extends FunctionReference<"mutation">>(
  mutation: Mutation
) {
  const run = useMutation(mutation);
  const [isPending, setIsPending] = useState(false);

  const mutate = useCallback(
    async (...args: OptionalRestArgs<Mutation>) => {
      setIsPending(true);
      try {
        return await run(...args);
      } finally {
        setIsPending(false);
      }
    },
    [run]
  );

  return { mutate, isPending };
}

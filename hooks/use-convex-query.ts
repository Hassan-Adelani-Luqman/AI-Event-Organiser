import { useQuery, useMutation } from "convex/react";
import type { OptionalRestArgsOrSkip } from "convex/react";
import type {
  FunctionReference,
  FunctionReturnType,
  OptionalRestArgs,
} from "convex/server";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/utils";

function toError(err: unknown): Error {
  return err instanceof Error ? err : new Error(String(err));
}

export const useConvexQuery = <Query extends FunctionReference<"query">>(
  query: Query,
  ...args: OptionalRestArgsOrSkip<Query>
) => {
  const result = useQuery(query, ...args);
  const [data, setData] = useState<FunctionReturnType<Query> | undefined>(
    undefined
  );
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Use effect to handle the state changes based on the query result
  useEffect(() => {
    if (result === undefined) {
      setIsLoading(true);
    } else {
      try {
        setData(result);
        setError(null);
      } catch (err) {
        const error = toError(err);
        setError(error);
        toast.error(error.message);
      } finally {
        setIsLoading(false);
      }
    }
  }, [result]);

  return {
    data,
    isLoading,
    error,
  };
};

export const useConvexMutation = <
  Mutation extends FunctionReference<"mutation">,
>(
  mutation: Mutation
) => {
  const mutationFn = useMutation(mutation);
  const [data, setData] = useState<FunctionReturnType<Mutation> | undefined>(
    undefined
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const mutate = async (
    ...args: OptionalRestArgs<Mutation>
  ): Promise<FunctionReturnType<Mutation>> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await mutationFn(...args);
      setData(response);
      return response;
    } catch (err) {
      const error = toError(err);
      setError(error);
      toast.error(getErrorMessage(err, "Something went wrong"));
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return { mutate, data, isLoading, error };
};

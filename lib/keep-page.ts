import { unstable_rethrow } from "next/navigation";

type FormState = { status: "error" | "success"; message: string } | null;

/**
 * Wraps a form's server action so a dropped connection shows a message. Without it the error
 * replaces the whole page, along with everything typed into the form.
 */
export function keepPageOnFailure<State extends FormState>(
  action: (state: State, formData: FormData) => Promise<State>,
) {
  return async (state: State, formData: FormData): Promise<State> => {
    try {
      return await action(state, formData);
    } catch (error) {
      // Redirects after signing in travel as errors and must pass through
      unstable_rethrow(error);
      return { status: "error", message: "Couldn't reach the server. Check your connection and try again." } as State;
    }
  };
}

/**
 * Simple error parser - Demo implementation
 *
 * The fake services in this demo throw plain Error objects (there's no real
 * HTTP layer), so this maps straight to a generalMessage instead of parsing
 * an Axios response shape like the @eappflow/ui-shell default does.
 */
import type { EafFormApiErrorParser } from "@eappflow/ui-shell-components";

/** The 422 body the fake services throw, like an Axios error's `response.data` */
function validationErrorsOf(
  error: unknown,
): Record<string, string[]> | undefined {
  const response = (error as { response?: { data?: unknown } })?.response;
  return (response?.data as { validationErrors?: Record<string, string[]> })
    ?.validationErrors;
}

export const parseApiError: EafFormApiErrorParser = (error) => {
  const validationErrors = validationErrorsOf(error);
  if (validationErrors) {
    return {
      status: 422,
      success: false,
      validationErrors,
      handleErrors: true,
    };
  }

  if (!(error instanceof Error)) {
    return { status: 0, success: false };
  }

  return {
    status: 422,
    success: false,
    generalMessage: error.message,
    handleErrors: true,
  };
};

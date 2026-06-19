/**
 * Helper function to safely extract a readable error message from API response/error objects.
 * Prevents React from crashing when rendering error values by ensuring a string is always returned.
 *
 * @param {any} error - The error object caught in the try-catch block.
 * @param {string} fallbackMessage - Fallback message if no message can be extracted.
 * @returns {string} The error message string.
 */
export const getErrorMessage = (error, fallbackMessage = 'An unexpected error occurred.') => {
  if (!error) {
    return fallbackMessage;
  }

  // If the error itself is already a string, return it
  if (typeof error === 'string') {
    return error;
  }

  // Check Axios error response data
  if (error.response?.data) {
    const data = error.response.data;

    // Backend might return a string directly as the body
    if (typeof data === 'string') {
      return data;
    }

    // Backend might return a JSON object containing message or error properties
    if (typeof data === 'object' && data !== null) {
      if (data.message && typeof data.message === 'string') {
        return data.message;
      }
      if (data.error && typeof data.error === 'string') {
        return data.error;
      }
    }
  }

  // Fallback to standard Error message
  if (error.message && typeof error.message === 'string') {
    return error.message;
  }

  return fallbackMessage;
};

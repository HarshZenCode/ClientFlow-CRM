/** Converts form values to an API payload: blank strings and undefined are dropped, numbers are coerced. */
export function toPayload(values, numberFields = []) {
  const out = {};
  Object.entries(values).forEach(([key, value]) => {
    if (value === '' || value === undefined || value === null) return;
    if (numberFields.includes(key)) {
      const n = Number(value);
      if (!Number.isNaN(n)) out[key] = n;
      return;
    }
    out[key] = typeof value === 'string' ? value.trim() : value;
  });
  return out;
}

/** Maps server field errors (from the API's errors map) onto react-hook-form fields. */
export function applyServerErrors(setError, error, fields = []) {
  const errors = error?.errors || {};
  let handled = false;
  Object.entries(errors).forEach(([field, message]) => {
    if (fields.includes(field)) {
      setError(field, { type: 'server', message });
      handled = true;
    }
  });
  return handled;
}

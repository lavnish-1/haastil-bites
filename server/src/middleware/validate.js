// Checks req.body against a Zod schema before the controller runs.
export function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body ?? {});

    if (!result.success) {
      const errors = {};
      for (const issue of result.error.issues) {
        const field = issue.path.join('.');
        errors[field] ??= issue.message; // keep only the first message for each field
      }
      return res.status(400).json({ message: 'Please check the highlighted fields', errors });
    }

    req.body = result.data; // the cleaned version: trimmed, lowercased, no extra fields
    next();
  };
}

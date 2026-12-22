import { useCallback, useState } from "react";

export type FormValues = Record<string, unknown>;
export type FormErrors<T extends FormValues> = Partial<Record<keyof T, string>>;
export type FormValidator<T extends FormValues> = (values: T) => FormErrors<T>;

export interface UseFormOptions<T extends FormValues> {
  initialValues: T;
  validate?: FormValidator<T>;
  onSubmit: (values: T) => void | Promise<void>;
}

export interface UseFormResult<T extends FormValues> {
  values: T;
  errors: FormErrors<T>;
  isSubmitting: boolean;
  isDirty: boolean;
  setValue: <K extends keyof T>(name: K, value: T[K]) => void;
  handleChange: (event: { target: { name: string; value: unknown; type?: string; checked?: boolean } }) => void;
  handleBlur: (name: keyof T) => void;
  validate: () => boolean;
  handleSubmit: (event?: { preventDefault?: () => void }) => Promise<void>;
  reset: (nextValues?: T) => void;
}

/** Small hook for controlled form state, validation, submission, and reset. */
export function useForm<T extends FormValues>({
  initialValues, validate: validateValues, onSubmit
}: UseFormOptions<T>): UseFormResult<T> {
  const [values, setValues] = useState<T>(initialValues);
  const [errors, setErrors] = useState<FormErrors<T>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<keyof T, boolean>>>({});

  const isDirty = Object.keys(initialValues).some(
    key => !Object.is(values[key as keyof T], initialValues[key as keyof T])
  );

  const setValue = useCallback(<K extends keyof T>(name: K, value: T[K]) => {
    setValues(current => ({ ...current, [name]: value }));
  }, []);

  const handleChange = useCallback((event: {
    target: { name: string; value: unknown; type?: string; checked?: boolean }
  }) => {
    const { name, value, type, checked } = event.target;
    setValues(current => ({
      ...current,
      [name]: type === "checkbox" ? Boolean(checked) : value
    }));
  }, []);

  const validate = useCallback(() => {
    const nextErrors = validateValues ? validateValues(values) : {};
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }, [validateValues, values]);

  const handleBlur = useCallback((name: keyof T) => {
    setTouched(current => ({ ...current, [name]: true }));
    if (validateValues) {
      const nextErrors = validateValues(values);
      setErrors(current => ({ ...current, [name]: nextErrors[name] }));
    }
  }, [validateValues, values]);

  const handleSubmit = useCallback(async (event?: { preventDefault?: () => void }) => {
    event?.preventDefault?.();
    const nextErrors = validateValues ? validateValues(values) : {};
    setErrors(nextErrors);
    setTouched(Object.keys(values).reduce<Partial<Record<keyof T, boolean>>>(
      (all, key) => ({ ...all, [key]: true }), {}
    ));
    if (Object.keys(nextErrors).length > 0) return;
    setIsSubmitting(true);
    try {
      await onSubmit(values);
    } finally {
      setIsSubmitting(false);
    }
  }, [onSubmit, validateValues, values]);

  const reset = useCallback((nextValues: T = initialValues) => {
    setValues(nextValues);
    setErrors({});
    setTouched({});
    setIsSubmitting(false);
  }, [initialValues]);

  return {
    values, errors, isSubmitting, isDirty: isDirty || Object.keys(touched).length > 0,
    setValue, handleChange, handleBlur, validate, handleSubmit, reset
  };
}

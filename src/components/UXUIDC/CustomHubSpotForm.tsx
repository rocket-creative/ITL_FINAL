'use client';

/**
 * |UXUIDC| Model Generation HubSpot Form Component
 * @version 1.0.0
 * @created 2026
 * @description Fully generated-styled form that submits programmatically to HubSpot
 * 
 * Features:
 * - Generated ingenious targeting laboratory brand styling (no HubSpot embed)
 * - Programmatic API submission
 * - Client-side validation
 * - Loading & success/error states
 * - Accessible & mobile-responsive
 */

import { useState, useRef, useEffect, FormEvent, ChangeEvent } from 'react';
import { submitToHubSpot, isValidEmail, isValidPhone, type HubSpotSubmitResponse } from '@/lib/hubspot';

export interface FormField {
  name: string;
  label: string;
  type: 'text' | 'email' | 'tel' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'number' | 'date';
  required?: boolean;
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
  rows?: number;
  validation?: (value: string) => string | null; // Returns error message or null
  /** Persistent help text, wired to the control with aria-describedby */
  helpText?: string;
  /** WCAG 2.1 Identify Input Purpose (1.3.5) */
  autoComplete?: string;
  /**
   * Rich label for a single checkbox, e.g. consent copy containing a link.
   * Falls back to `label` when omitted.
   */
  labelNode?: React.ReactNode;
  /** Replaces the generic "<label> is required" error */
  requiredMessage?: string;
  min?: number | string;
  max?: number | string;
  maxLength?: number;
}

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontFamily: 'Poppins, sans-serif',
  fontSize: '.9rem',
  fontWeight: 500,
  color: '#0a253c',
  marginBottom: '8px',
};

const helpTextStyle: React.CSSProperties = {
  fontFamily: 'var(--system-ui)',
  fontSize: '.8rem',
  color: '#5a5a5a',
  margin: '0 0 8px',
  lineHeight: 1.5,
};

/** Error text pairs an icon with the message so color is never the only cue. */
const fieldErrorStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '6px',
  fontFamily: 'var(--system-ui)',
  fontSize: '.85rem',
  color: '#b91c1c',
  marginTop: '6px',
  marginBottom: 0,
};

/** 44px minimum touch target for checkbox and radio rows. */
const checkboxRowStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '10px',
  minHeight: '44px',
  padding: '10px 0',
  cursor: 'pointer',
};

const checkboxInputStyle: React.CSSProperties = {
  width: '20px',
  height: '20px',
  marginTop: '1px',
  flexShrink: 0,
  accentColor: '#008080',
  cursor: 'pointer',
};

interface CustomHubSpotFormProps {
  portalId: string;
  formGuid: string;
  fields: FormField[];
  submitButtonText?: string;
  successMessage?: string;
  errorMessage?: string;
  className?: string;
  /** Fired when form submits successfully (for GA4 generate_lead, etc.) */
  onSuccess?: () => void;
  /** Pre-fill form fields (e.g. from URL params) */
  initialValues?: Record<string, string>;
  /** Optional transport for local previews. Other forms keep the existing submission path. */
  submitOverride?: (payload: Record<string, string | string[]>) => Promise<HubSpotSubmitResponse>;
}

export default function CustomHubSpotForm({
  portalId,
  formGuid,
  fields,
  submitButtonText = 'Submit',
  successMessage = 'Thank you! We\'ll be in touch soon.',
  errorMessage = 'Something went wrong. Please try again or contact us directly.',
  className = '',
  onSuccess,
  initialValues,
  submitOverride,
}: CustomHubSpotFormProps) {
  const [formData, setFormData] = useState<Record<string, string | string[]>>(initialValues ?? {});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const errorBannerRef = useRef<HTMLDivElement>(null);
  const fieldRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (!initialValues) return;
    setFormData((current) => {
      let changed = false;
      const next = { ...current };
      for (const [name, value] of Object.entries(initialValues)) {
        if (!value) continue;
        const existing = current[name];
        if (typeof existing === 'string' && existing.length > 0) continue;
        if (Array.isArray(existing) && existing.length > 0) continue;
        if (existing === value) continue;
        next[name] = value;
        changed = true;
      }
      return changed ? next : current;
    });
  }, [initialValues]);

  useEffect(() => {
    if (submitStatus !== 'error') return;
    errorBannerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [submitStatus]);

  const scrollToFirstError = (errorMap: Record<string, string>) => {
    const firstErrorField = fields.find((field) => errorMap[field.name]);
    if (!firstErrorField) return;
    const el = fieldRefs.current[firstErrorField.name] ?? document.getElementById(firstErrorField.name);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (el && 'focus' in el && typeof el.focus === 'function') {
      el.focus({ preventScroll: true });
    }
  };

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      const currentValue = formData[name] as string[] || [];
      
      setFormData(prev => ({
        ...prev,
        [name]: checked
          ? [...currentValue, value]
          : currentValue.filter(v => v !== value),
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }

    // Clear error for this field when user types
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  /**
   * Single (non-grouped) checkbox stores 'true' / '' rather than an array so a
   * consent box maps to a HubSpot boolean property.
   */
  const handleSingleCheckbox = (name: string, checked: boolean) => {
    setFormData((prev) => ({ ...prev, [name]: checked ? 'true' : '' }));
    if (errors[name]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    fields.forEach(field => {
      const value = formData[field.name];

      // Check required fields
      if (field.required && (!value || (Array.isArray(value) && value.length === 0))) {
        newErrors[field.name] = field.requiredMessage ?? `${field.label} is required`;
        return;
      }

      // Skip validation if field is empty and not required
      if (!value) return;

      // Email validation
      if (field.type === 'email' && typeof value === 'string' && !isValidEmail(value)) {
        newErrors[field.name] = 'Please enter a valid email address';
      }

      // Phone validation: optional field, but if filled must be 10 to 15 digits
      if (field.type === 'tel' && typeof value === 'string' && !isValidPhone(value)) {
        newErrors[field.name] = 'Enter a 10 to 15 digit phone number, or leave blank';
      }

      // Generated validation
      if (field.validation && typeof value === 'string') {
        const error = field.validation(value);
        if (error) {
          newErrors[field.name] = error;
        }
      }
    });

    setErrors(newErrors);
    const valid = Object.keys(newErrors).length === 0;
    if (!valid) {
      // Defer until error DOM is painted
      requestAnimationFrame(() => scrollToFirstError(newErrors));
    }
    return valid;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    setIsSubmitting(true);
    setSubmitStatus('idle');

    // Omit empty optional values so HubSpot does not reject blank phone/selects
    const payload: Record<string, string | string[]> = {};
    Object.entries(formData).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        if (value.length > 0) payload[key] = value;
        return;
      }
      if (typeof value === 'string' && value.trim() !== '') {
        payload[key] = value.trim();
      }
    });

    try {
      const result = submitOverride
        ? await submitOverride(payload)
        : await submitToHubSpot(portalId, formGuid, payload);

      if (result.success) {
        onSuccess?.();
        setSubmitStatus('success');
        setFormData({});
      } else {
        setSubmitStatus('error');
        if (!submitOverride) console.error('HubSpot submission failed:', result.errors);
      }
    } catch (error) {
      setSubmitStatus('error');
      console.error('Form submission error:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Success state
  if (submitStatus === 'success') {
    return (
      <div
        className={className}
        style={{
          padding: '40px',
          textAlign: 'center',
          backgroundColor: '#f0fdf4',
          borderRadius: '12px',
          border: '2px solid #86efac',
        }}
      >
        <svg
          style={{ margin: '0 auto 16px', display: 'block' }}
          width="48"
          height="48"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#16a34a"
          strokeWidth="2"
        >
          <path d="M20 6L9 17l-5-5" />
        </svg>
        <h3
          style={{
            fontFamily: 'Poppins, sans-serif',
            fontSize: '1.5rem',
            fontWeight: 600,
            color: '#16a34a',
            marginBottom: '12px',
          }}
        >
          Success!
        </h3>
        <p
          style={{
            fontFamily: 'var(--system-ui)',
            fontSize: '.95rem',
            color: '#15803d',
            lineHeight: 1.6,
          }}
        >
          {successMessage}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className={className}>
      {/* Error banner */}
      {submitStatus === 'error' && (
        <div
          ref={errorBannerRef}
          role="alert"
          tabIndex={-1}
          style={{
            padding: '16px',
            marginBottom: '24px',
            backgroundColor: '#fef2f2',
            borderRadius: '8px',
            border: '1px solid #fecaca',
          }}
        >
          <p
            style={{
              fontFamily: 'var(--system-ui)',
              fontSize: '.9rem',
              color: '#dc2626',
              margin: 0,
            }}
          >
            {errorMessage}
          </p>
        </div>
      )}

      {/* Form fields */}
      {fields.map(field => {
        const helpId = `${field.name}-help`;
        const errorId = `${field.name}-error`;
        const describedBy =
          [field.helpText ? helpId : null, errors[field.name] ? errorId : null]
            .filter(Boolean)
            .join(' ') || undefined;
        const isSingleCheckbox = field.type === 'checkbox' && !field.options;
        const isGroup = field.type === 'radio' || (field.type === 'checkbox' && !!field.options);

        const helpNode = field.helpText ? (
          <p id={helpId} style={helpTextStyle}>
            {field.helpText}
          </p>
        ) : null;

        const errorNode = errors[field.name] ? (
          <p id={errorId} style={fieldErrorStyle}>
            <span aria-hidden="true">&#9888;</span>
            <span>{errors[field.name]}</span>
          </p>
        ) : null;

        if (isSingleCheckbox) {
          const checked = formData[field.name] === 'true';
          return (
            <div key={field.name} style={{ marginBottom: '20px' }}>
              <label htmlFor={field.name} style={checkboxRowStyle}>
                <input
                  id={field.name}
                  name={field.name}
                  type="checkbox"
                  ref={(el) => {
                    fieldRefs.current[field.name] = el;
                  }}
                  checked={checked}
                  onChange={(e) => handleSingleCheckbox(field.name, e.target.checked)}
                  aria-invalid={errors[field.name] ? true : undefined}
                  aria-describedby={describedBy}
                  style={checkboxInputStyle}
                />
                <span style={{ fontSize: '.875rem', lineHeight: 1.5, color: '#333' }}>
                  {field.labelNode ?? field.label}
                  {field.required && (
                    <span style={{ color: '#dc2626', marginLeft: '4px' }}>*</span>
                  )}
                </span>
              </label>
              {helpNode}
              {errorNode}
            </div>
          );
        }

        if (isGroup) {
          const selected = formData[field.name];
          return (
            <fieldset
              key={field.name}
              style={{ marginBottom: '20px', border: 0, padding: 0, margin: '0 0 20px' }}
              aria-describedby={describedBy}
            >
              <legend style={{ ...labelStyle, padding: 0 }}>
                {field.label}
                {field.required && (
                  <span style={{ color: '#dc2626', marginLeft: '4px' }}>*</span>
                )}
              </legend>
              {helpNode}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {field.options?.map((option, optionIndex) => {
                  const optionId = `${field.name}-${option.value}`;
                  const isChecked =
                    field.type === 'radio'
                      ? selected === option.value
                      : Array.isArray(selected) && selected.includes(option.value);
                  return (
                    <label key={option.value} htmlFor={optionId} style={checkboxRowStyle}>
                      <input
                        id={optionId}
                        name={field.name}
                        type={field.type}
                        value={option.value}
                        checked={isChecked}
                        onChange={handleChange}
                        ref={
                          optionIndex === 0
                            ? (el) => {
                                fieldRefs.current[field.name] = el;
                              }
                            : undefined
                        }
                        aria-invalid={errors[field.name] ? true : undefined}
                        style={checkboxInputStyle}
                      />
                      <span style={{ fontSize: '.875rem', lineHeight: 1.5, color: '#333' }}>
                        {option.label}
                      </span>
                    </label>
                  );
                })}
              </div>
              {errorNode}
            </fieldset>
          );
        }

        return (
        <div key={field.name} style={{ marginBottom: '20px' }}>
          <label htmlFor={field.name} style={labelStyle}>
            {field.label}
            {field.required && (
              <span style={{ color: '#dc2626', marginLeft: '4px' }}>*</span>
            )}
          </label>

          {helpNode}

          {field.type === 'textarea' ? (
            <textarea
              id={field.name}
              name={field.name}
              ref={(el) => {
                fieldRefs.current[field.name] = el;
              }}
              value={(formData[field.name] as string) || ''}
              onChange={handleChange}
              placeholder={field.placeholder}
              rows={field.rows || 4}
              required={field.required}
              maxLength={field.maxLength}
              aria-invalid={errors[field.name] ? true : undefined}
              aria-describedby={describedBy}
              style={{
                width: '100%',
                padding: '12px 16px',
                fontFamily: 'var(--system-ui)',
                fontSize: '.95rem',
                color: '#333',
                backgroundColor: '#ffffff',
                border: `1px solid ${errors[field.name] ? '#dc2626' : '#e0e0e0'}`,
                borderRadius: '6px',
                outline: 'none',
                resize: 'vertical',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#008080';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = errors[field.name] ? '#dc2626' : '#e0e0e0';
              }}
            />
          ) : field.type === 'select' ? (
            <select
              id={field.name}
              name={field.name}
              ref={(el) => {
                fieldRefs.current[field.name] = el;
              }}
              value={(formData[field.name] as string) || ''}
              onChange={handleChange}
              required={field.required}
              autoComplete={field.autoComplete}
              aria-invalid={errors[field.name] ? true : undefined}
              aria-describedby={describedBy}
              style={{
                width: '100%',
                padding: '12px 16px',
                fontFamily: 'var(--system-ui)',
                fontSize: '.95rem',
                color: '#333',
                backgroundColor: '#ffffff',
                border: `1px solid ${errors[field.name] ? '#dc2626' : '#e0e0e0'}`,
                borderRadius: '6px',
                outline: 'none',
                cursor: 'pointer',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#008080';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = errors[field.name] ? '#dc2626' : '#e0e0e0';
              }}
            >
              <option value="">Select {field.label}</option>
              {field.options?.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          ) : (
            <input
              id={field.name}
              name={field.name}
              type={field.type}
              ref={(el) => {
                fieldRefs.current[field.name] = el;
              }}
              value={(formData[field.name] as string) || ''}
              onChange={handleChange}
              placeholder={field.placeholder}
              required={field.required}
              autoComplete={field.autoComplete}
              min={field.min}
              max={field.max}
              maxLength={field.maxLength}
              aria-invalid={errors[field.name] ? true : undefined}
              aria-describedby={describedBy}
              style={{
                width: '100%',
                padding: '12px 16px',
                fontFamily: 'var(--system-ui)',
                fontSize: '.95rem',
                color: '#333',
                backgroundColor: '#ffffff',
                border: `1px solid ${errors[field.name] ? '#dc2626' : '#e0e0e0'}`,
                borderRadius: '6px',
                outline: 'none',
                transition: 'border-color 0.2s',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#008080';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = errors[field.name] ? '#dc2626' : '#e0e0e0';
              }}
            />
          )}

          {errorNode}
        </div>
        );
      })}

      {/* Submit button */}
      <button
        type="submit"
        disabled={isSubmitting}
        style={{
          width: '100%',
          padding: '14px 24px',
          fontFamily: 'Poppins, sans-serif',
          fontSize: '.95rem',
          fontWeight: 600,
          color: '#ffffff',
          backgroundColor: isSubmitting ? '#9ca3af' : '#008080',
          border: 'none',
          borderRadius: '6px',
          cursor: isSubmitting ? 'not-allowed' : 'pointer',
          transition: 'all 0.2s',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
        }}
        onMouseOver={(e) => {
          if (!isSubmitting) {
            e.currentTarget.style.backgroundColor = '#006666';
            e.currentTarget.style.transform = 'translateY(-1px)';
          }
        }}
        onMouseOut={(e) => {
          if (!isSubmitting) {
            e.currentTarget.style.backgroundColor = '#008080';
            e.currentTarget.style.transform = 'translateY(0)';
          }
        }}
      >
        {isSubmitting ? (
          <>
            <svg
              style={{ animation: 'spin 1s linear infinite' }}
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="12" cy="12" r="10" opacity="0.25" />
              <path d="M12 2a10 10 0 0 1 10 10" opacity="0.75" />
            </svg>
            <span>Submitting...</span>
            <style jsx>{`
              @keyframes spin {
                from {
                  transform: rotate(0deg);
                }
                to {
                  transform: rotate(360deg);
                }
              }
            `}</style>
          </>
        ) : (
          <>
            <span>{submitButtonText}</span>
            <span>→</span>
          </>
        )}
      </button>
    </form>
  );
}

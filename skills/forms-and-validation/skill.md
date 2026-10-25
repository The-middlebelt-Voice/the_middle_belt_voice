# Forms and Validation Skill

## Purpose
Make all forms predictable, accessible, secure, and easy to recover from errors.

## Client and server validation
Use client validation for immediate feedback and server validation as the authority. Validate types, lengths, formats, required fields, and allowed values. Normalize only where semantics allow it (for example trimming whitespace and normalizing email case). Never trust client-side validation alone.

## UX states
Every submission should prevent accidental duplicate requests and show submitting, success, validation error, server error, and network failure states. Preserve user input after recoverable errors. Explain how to correct invalid fields. Do not show a success message until the backend confirms success.

## Accessibility
Associate labels with controls, describe constraints, connect error text using accessible attributes, focus the first invalid field where appropriate, and announce dynamic feedback to assistive technology. Do not rely on color alone. Ensure dialogs trap and restore focus correctly.

## Security
Never include passwords, tokens, or sensitive form values in logs or analytics. Protect cookie-authenticated mutations against CSRF. Use generic responses for sensitive flows where enumeration is a risk. Sanitize/render submitted content safely.

## Project-specific forms
Follow approved flows for admin login, contact, comments, guest messages, category subscriptions, subscription verification/preferences/unsubscribe, content editing, and magazine uploads. Do not introduce public reader registration.

## Testing and completion
Test valid and invalid inputs, keyboard-only use, repeated submission, server rejection, expired links, and network errors. Reuse established form components and avoid browser `alert()` for routine feedback.

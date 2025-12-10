/**
 * @org/auth-ui - LoginForm Tests
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders, userEvent } from '../test/test-utils';
import { LoginForm } from './LoginForm';
import { es, en } from '../i18n';

// Mock useAuth hook
vi.mock('@org/auth-client', () => ({
  useAuth: vi.fn(() => ({
    signIn: {
      mutateAsync: vi.fn(),
      isPending: false,
      error: null,
    },
    isLoading: false,
  })),
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
}));

describe('LoginForm', () => {
  const mockOnSuccess = vi.fn();
  const mockOnSignUpClick = vi.fn();
  const mockOnForgotPasswordClick = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Rendering', () => {
    it('renders login form with all elements', () => {
      renderWithProviders(<LoginForm translations={es} />);

      expect(screen.getByRole('heading', { name: /iniciar sesión/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/correo electrónico/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/contraseña/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /iniciar sesión/i })).toBeInTheDocument();
    });

    it('renders with English translations', () => {
      renderWithProviders(<LoginForm translations={en} />);

      expect(screen.getByRole('heading', { name: /sign in/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
    });

    it('shows remember me checkbox when enabled', () => {
      renderWithProviders(<LoginForm showRememberMe={true} translations={es} />);

      expect(screen.getByLabelText(/recordarme/i)).toBeInTheDocument();
    });

    it('hides remember me checkbox when disabled', () => {
      renderWithProviders(<LoginForm showRememberMe={false} translations={es} />);

      expect(screen.queryByLabelText(/recordarme/i)).not.toBeInTheDocument();
    });

    it('shows forgot password link when enabled', () => {
      renderWithProviders(
        <LoginForm
          showForgotPasswordLink={true}
          onForgotPasswordClick={mockOnForgotPasswordClick}
          translations={es}
        />
      );

      expect(screen.getByText(/¿olvidaste tu contraseña\?/i)).toBeInTheDocument();
    });

    it('shows sign up link when enabled', () => {
      renderWithProviders(
        <LoginForm
          showSignUpLink={true}
          onSignUpClick={mockOnSignUpClick}
          translations={es}
        />
      );

      expect(screen.getByText(/regístrate/i)).toBeInTheDocument();
    });
  });

  describe('Validation', () => {
    it('shows error when email is empty', async () => {
      const user = userEvent.setup();
      renderWithProviders(<LoginForm translations={es} />);

      const submitButton = screen.getByRole('button', { name: /iniciar sesión/i });
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/este campo es obligatorio/i)).toBeInTheDocument();
      });
    });

    it('shows error when email is invalid', async () => {
      const user = userEvent.setup();
      renderWithProviders(<LoginForm translations={es} />);

      const emailInput = screen.getByLabelText(/correo electrónico/i);
      const submitButton = screen.getByRole('button', { name: /iniciar sesión/i });

      await user.type(emailInput, 'invalid-email');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getByText(/email inválido/i)).toBeInTheDocument();
      });
    });

    it('shows error when password is empty', async () => {
      const user = userEvent.setup();
      renderWithProviders(<LoginForm translations={es} />);

      const emailInput = screen.getByLabelText(/correo electrónico/i);
      const submitButton = screen.getByRole('button', { name: /iniciar sesión/i });

      await user.type(emailInput, 'test@example.com');
      await user.click(submitButton);

      await waitFor(() => {
        expect(screen.getAllByText(/este campo es obligatorio/i)).toHaveLength(1);
      });
    });

    it('clears field error when user types', async () => {
      const user = userEvent.setup();
      renderWithProviders(<LoginForm translations={es} />);

      const emailInput = screen.getByLabelText(/correo electrónico/i);
      const submitButton = screen.getByRole('button', { name: /iniciar sesión/i });

      // Trigger validation error
      await user.click(submitButton);
      await waitFor(() => {
        expect(screen.getByText(/este campo es obligatorio/i)).toBeInTheDocument();
      });

      // Type in field
      await user.type(emailInput, 'test@example.com');

      // Error should be cleared
      await waitFor(() => {
        expect(screen.queryByText(/este campo es obligatorio/i)).not.toBeInTheDocument();
      });
    });
  });

  describe('Navigation', () => {
    it('calls onSignUpClick when sign up link is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <LoginForm
          onSignUpClick={mockOnSignUpClick}
          translations={es}
        />
      );

      const signUpLink = screen.getByText(/regístrate/i);
      await user.click(signUpLink);

      expect(mockOnSignUpClick).toHaveBeenCalledTimes(1);
    });

    it('calls onForgotPasswordClick when forgot password link is clicked', async () => {
      const user = userEvent.setup();
      renderWithProviders(
        <LoginForm
          onForgotPasswordClick={mockOnForgotPasswordClick}
          translations={es}
        />
      );

      const forgotPasswordLink = screen.getByText(/¿olvidaste tu contraseña\?/i);
      await user.click(forgotPasswordLink);

      expect(mockOnForgotPasswordClick).toHaveBeenCalledTimes(1);
    });
  });

  describe('Accessibility', () => {
    it('has proper form structure', () => {
      renderWithProviders(<LoginForm translations={es} />);

      const form = screen.getByRole('form', { hidden: true });
      expect(form).toHaveAttribute('novalidate');
    });

    it('has proper autocomplete attributes', () => {
      renderWithProviders(<LoginForm translations={es} />);

      const emailInput = screen.getByLabelText(/correo electrónico/i);
      const passwordInput = screen.getByLabelText(/contraseña/i);

      expect(emailInput).toHaveAttribute('autocomplete', 'email');
      expect(passwordInput).toHaveAttribute('autocomplete', 'current-password');
    });

    it('has proper input types', () => {
      renderWithProviders(<LoginForm translations={es} />);

      const emailInput = screen.getByLabelText(/correo electrónico/i);
      const passwordInput = screen.getByLabelText(/contraseña/i);

      expect(emailInput).toHaveAttribute('type', 'email');
      expect(passwordInput).toHaveAttribute('type', 'password');
    });

    it('error messages have alert role', async () => {
      const user = userEvent.setup();
      renderWithProviders(<LoginForm translations={es} />);

      const submitButton = screen.getByRole('button', { name: /iniciar sesión/i });
      await user.click(submitButton);

      await waitFor(() => {
        const errors = screen.getAllByRole('alert');
        expect(errors.length).toBeGreaterThan(0);
      });
    });
  });

  describe('Custom className', () => {
    it('applies custom className', () => {
      const { container } = renderWithProviders(
        <LoginForm className="custom-class" translations={es} />
      );

      const formContainer = container.querySelector('.auth-login-form');
      expect(formContainer).toHaveClass('custom-class');
    });
  });
});

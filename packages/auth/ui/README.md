# @org/auth-ui

Pre-built React UI components for authentication in the Kameleon Platform. Provides ready-to-use forms and components with full TypeScript support and i18n.

## Installation

```bash
pnpm add @org/auth-ui @org/auth-client
```

## Features

- **Ready-to-Use Components**: Login, Register, Forgot Password, Profile, and User Menu components
- **Full TypeScript Support**: Fully typed components and props
- **Internationalization**: Built-in Spanish and English translations
- **Form Validation**: Client-side validation with helpful error messages
- **Accessible**: Follows web accessibility best practices
- **Customizable**: Flexible props and CSS classes for styling
- **Zero Config**: Works out of the box with sensible defaults

## Quick Start

### 1. Setup AuthProvider

```tsx
import { AuthProvider } from '@org/auth-client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider apiConfig={{ baseUrl: '/api/auth' }}>
        <YourApp />
      </AuthProvider>
    </QueryClientProvider>
  );
}
```

### 2. Use UI Components

```tsx
import { LoginForm } from '@org/auth-ui';
import { useNavigate } from 'react-router-dom';

function LoginPage() {
  const navigate = useNavigate();

  return (
    <LoginForm
      onSuccess={() => navigate('/dashboard')}
      onSignUpClick={() => navigate('/register')}
      onForgotPasswordClick={() => navigate('/forgot-password')}
    />
  );
}
```

## Components

### LoginForm

Login form with email/password authentication.

**Props:**
- `onSuccess?`: Callback when login succeeds
- `onSignUpClick?`: Callback when navigating to signup
- `onForgotPasswordClick?`: Callback when navigating to forgot password
- `translations?`: Custom translations (default: Spanish)
- `className?`: Custom CSS class
- `showRememberMe?`: Show remember me checkbox (default: true)
- `showSignUpLink?`: Show signup link (default: true)
- `showForgotPasswordLink?`: Show forgot password link (default: true)

**Example:**
```tsx
<LoginForm
  onSuccess={() => navigate('/dashboard')}
  onSignUpClick={() => navigate('/register')}
  onForgotPasswordClick={() => navigate('/forgot-password')}
  translations={en}
  showRememberMe={true}
/>
```

### RegisterForm

User registration form.

**Props:**
- `onSuccess?`: Callback when registration succeeds
- `onSignInClick?`: Callback when navigating to login
- `translations?`: Custom translations
- `className?`: Custom CSS class
- `showSignInLink?`: Show sign in link (default: true)
- `requireNames?`: Require first and last name fields (default: false)

**Example:**
```tsx
<RegisterForm
  onSuccess={() => navigate('/onboarding')}
  onSignInClick={() => navigate('/login')}
  requireNames={true}
  translations={en}
/>
```

### ForgotPasswordForm

Password reset request form.

**Props:**
- `onSuccess?`: Callback when reset email is sent
- `onBackToLogin?`: Callback when navigating back to login
- `translations?`: Custom translations
- `className?`: Custom CSS class

**Example:**
```tsx
<ForgotPasswordForm
  onSuccess={() => showNotification('Check your email!')}
  onBackToLogin={() => navigate('/login')}
/>
```

### ProfileForm

User profile editing form with comprehensive fields.

**Props:**
- `onSuccess?`: Callback when profile update succeeds
- `translations?`: Custom translations
- `className?`: Custom CSS class
- `showExtendedFields?`: Show professional and preferences sections (default: true)

**Example:**
```tsx
<ProfileForm
  onSuccess={() => showNotification('Profile updated!')}
  showExtendedFields={true}
  translations={es}
/>
```

**Features:**
- Personal Information: firstName, lastName, displayName
- Contact Information: email (read-only), phone, mobile
- Professional Information: title, jobTitle, department
- Preferences: language, timezone
- Phone number validation (E.164 format)
- Dirty state tracking

### UserMenu

Dropdown menu component with user info and navigation.

**Props:**
- `onProfileClick?`: Callback when profile option is clicked
- `onSettingsClick?`: Callback when settings option is clicked
- `onLogoutSuccess?`: Callback after successful logout
- `translations?`: Custom translations
- `className?`: Custom CSS class
- `showAvatar?`: Show user avatar (default: true)
- `showName?`: Show user name (default: true)
- `showSettings?`: Show settings option (default: true)
- `confirmLogout?`: Confirm before logout (default: true)

**Example:**
```tsx
<UserMenu
  onProfileClick={() => navigate('/profile')}
  onSettingsClick={() => navigate('/settings')}
  onLogoutSuccess={() => navigate('/login')}
  showSettings={true}
  confirmLogout={true}
/>
```

**Features:**
- User avatar with fallback to initials
- Display name with fallback logic
- Profile and settings navigation
- Logout with optional confirmation
- Click-outside and Escape key support
- Accessible dropdown menu

## Internationalization

The library includes Spanish and English translations by default.

### Using English Translations

```tsx
import { LoginForm, en } from '@org/auth-ui';

<LoginForm translations={en} />
```

### Custom Translations

Create your own translation object:

```tsx
import type { AuthTranslations } from '@org/auth-ui';

const customTranslations: AuthTranslations = {
  common: {
    email: 'Your Email',
    password: 'Your Password',
    // ... other translations
  },
  login: {
    title: 'Welcome Back',
    // ... other translations
  },
  // ... other sections
};

<LoginForm translations={customTranslations} />
```

### Available Translation Keys

Translations are organized into sections:
- `common`: Shared strings (email, password, submit, etc.)
- `login`: Login form strings
- `register`: Registration form strings
- `forgotPassword`: Forgot password form strings
- `resetPassword`: Reset password form strings
- `changePassword`: Change password form strings
- `profile`: Profile form strings
- `userMenu`: User menu strings
- `validation`: Validation error messages
- `errors`: API error messages

## Styling

All components use consistent CSS class naming:

```tsx
// Base classes
.auth-{component}-form        // Form container
.auth-form-header             // Form header
.auth-form-title              // Form title
.auth-form-subtitle           // Form subtitle
.auth-form                    // Form element
.auth-form-field              // Field container
.auth-form-label              // Label element
.auth-form-input              // Input element
.auth-form-input-error        // Input with error
.auth-form-field-error        // Error message
.auth-form-error              // Server error alert
.auth-form-submit             // Submit button
.auth-form-link               // Link button
.auth-form-link-container     // Link container
.auth-form-footer             // Form footer
.auth-form-checkbox           // Checkbox container
.auth-form-checkbox-input     // Checkbox input
.auth-form-checkbox-label     // Checkbox label
.auth-form-row                // Row for multiple fields
.auth-form-section            // Section container
.auth-form-section-title      // Section title
.auth-form-actions            // Action buttons container
.auth-form-hint               // Hint text

// UserMenu specific
.auth-user-menu               // Menu container
.auth-user-menu-trigger       // Trigger button
.auth-user-menu-avatar        // Avatar container
.auth-user-menu-avatar-img    // Avatar image
.auth-user-menu-avatar-initials // Avatar initials
.auth-user-menu-name          // User name
.auth-user-menu-icon          // Dropdown icon
.auth-user-menu-dropdown      // Dropdown container
.auth-user-menu-header        // Dropdown header
.auth-user-menu-option        // Menu option button
.auth-user-menu-option-danger // Dangerous option (logout)
.auth-user-menu-confirm       // Confirmation dialog
```

### Example Styling

```css
/* Custom styling */
.auth-login-form {
  max-width: 400px;
  margin: 0 auto;
  padding: 2rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.auth-form-title {
  font-size: 2rem;
  font-weight: bold;
  color: #333;
}

.auth-form-input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.auth-form-input-error {
  border-color: #ef4444;
}

.auth-form-submit {
  width: 100%;
  padding: 0.75rem;
  background: #3b82f6;
  color: white;
  border: none;
  border-radius: 4px;
  font-weight: 500;
  cursor: pointer;
}

.auth-form-submit:hover {
  background: #2563eb;
}

.auth-form-submit:disabled {
  background: #9ca3af;
  cursor: not-allowed;
}
```

## Validation

All forms include comprehensive client-side validation:

### Email Validation
- Required field check
- Email format validation using regex

### Password Validation
- Required field check
- Minimum length (8 characters)
- Strength check (uppercase, lowercase, numbers)
- Password confirmation match

### Phone Validation
- E.164 international format validation
- Regex: `/^\+?[1-9]\d{1,14}$/`
- Examples: `+34123456789`, `+1234567890`

### Display Name Validation
- Maximum length (200 characters)
- Allowed characters: letters, numbers, spaces, and `-_.áéíóúñ`

## Error Handling

Components handle both client-side validation errors and server errors:

```tsx
// Client-side validation errors
const errors = {
  email: 'Email inválido',
  password: 'La contraseña debe tener al menos 8 caracteres'
};

// Server errors (from API)
const errorCode = error?.response?.data?.error?.code;
// Maps to translation: t.errors[errorCode]
```

### Common Error Codes
- `INVALID_CREDENTIALS`: Invalid email or password
- `EMAIL_NOT_VERIFIED`: Email verification required
- `USER_NOT_FOUND`: User not found
- `EMAIL_ALREADY_EXISTS`: Email already registered
- `TOKEN_EXPIRED`: Session/token expired
- `PASSWORD_TOO_WEAK`: Password doesn't meet requirements
- `PASSWORDS_DONT_MATCH`: Password confirmation doesn't match
- `INCORRECT_PASSWORD`: Current password is incorrect
- `USER_SUSPENDED`: Account suspended
- `NETWORK_ERROR`: Connection error
- `UNKNOWN_ERROR`: Unexpected error

## Accessibility

All components follow accessibility best practices:

- Semantic HTML elements
- Proper ARIA attributes (`role`, `aria-label`, etc.)
- Keyboard navigation support
- Focus management
- Screen reader friendly error messages
- Form validation with `noValidate` for custom messages
- Proper `autocomplete` attributes

## Complete Example

Full authentication flow example:

```tsx
import {
  LoginForm,
  RegisterForm,
  ForgotPasswordForm,
  ProfileForm,
  UserMenu,
  es
} from '@org/auth-ui';
import { AuthProvider } from '@org/auth-client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

function App() {
  return (
    <AuthProvider apiConfig={{ baseUrl: '/api/auth' }}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

function LoginPage() {
  const navigate = useNavigate();

  return (
    <div className="container">
      <LoginForm
        onSuccess={() => navigate('/dashboard')}
        onSignUpClick={() => navigate('/register')}
        onForgotPasswordClick={() => navigate('/forgot-password')}
        translations={es}
      />
    </div>
  );
}

function Dashboard() {
  const navigate = useNavigate();

  return (
    <div>
      <header>
        <UserMenu
          onProfileClick={() => navigate('/profile')}
          onSettingsClick={() => navigate('/settings')}
          onLogoutSuccess={() => navigate('/login')}
        />
      </header>
      <main>
        {/* Dashboard content */}
      </main>
    </div>
  );
}

function ProfilePage() {
  return (
    <div className="container">
      <ProfileForm
        onSuccess={() => alert('Profile updated!')}
        showExtendedFields={true}
      />
    </div>
  );
}
```

## Best Practices

1. **Always provide callbacks**: Use `onSuccess`, `onError` callbacks for better UX.

2. **Handle loading states**: Components manage their own loading states, but you may want to add page-level loading indicators.

3. **Use translations**: Always provide appropriate translations for your audience.

4. **Style consistently**: Use the provided CSS classes to maintain consistent styling.

5. **Validate server-side**: Client-side validation is for UX; always validate on the server.

6. **Test accessibility**: Ensure your styled components maintain accessibility.

7. **Provide feedback**: Show success/error notifications after form submissions.

## Dependencies

- `react` ^18.0.0
- `react-dom` ^18.0.0
- `@org/auth-client` workspace:*
- `@org/auth-types` workspace:*

## License

Proprietary - KameleonLabs Platform

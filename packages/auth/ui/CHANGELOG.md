# @org/auth-ui Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres on [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.0.1] - 2025-01-09

### Added
- Initial release of @org/auth-ui
- **Core Form Components**
  - `LoginForm`: Email/password authentication form
    - Remember me checkbox
    - Forgot password link
    - Sign up navigation link
    - Client-side validation
  - `RegisterForm`: User registration form
    - Email, password, password confirmation
    - Optional first name and last name fields
    - Configurable name requirement
    - Password strength validation
  - `ForgotPasswordForm`: Password reset request form
    - Email input with validation
    - Success state with back to login
    - Clean, simple interface
  - `ProfileForm`: Comprehensive profile editing form
    - Personal information section
    - Contact information section
    - Professional information section (optional)
    - Preferences section (optional)
    - Phone number validation (E.164 format)
    - Dirty state tracking
    - Extended fields toggle
  - `UserMenu`: Dropdown user menu component
    - User avatar with initials fallback
    - Display name with smart fallback logic
    - Profile navigation
    - Settings navigation (optional)
    - Logout with confirmation (optional)
    - Click-outside detection
    - Escape key support
- **Internationalization (i18n)**
  - Spanish translations (es) - default
  - English translations (en)
  - Type-safe AuthTranslations interface
  - Custom translation support
  - Organized translation keys by component
- **Validation**
  - Email format validation
  - Password strength validation
    - Minimum 8 characters
    - Uppercase, lowercase, and numbers required
  - Password confirmation matching
  - Phone number E.164 format validation
  - Display name validation
  - Real-time field validation
  - Clear error messages
- **User Experience**
  - Loading states on all forms
  - Disabled inputs during submission
  - Server error handling
  - Field-level error display
  - Success state handling
  - Form dirty state tracking
  - Auto-complete attributes
  - Accessibility support
- **Styling**
  - Consistent CSS class naming
  - BEM-like methodology
  - Customizable via className prop
  - Component-specific classes
  - State classes (error, loading, disabled)
  - Responsive-ready structure
- **Accessibility**
  - Semantic HTML elements
  - ARIA attributes (role, aria-label)
  - Keyboard navigation support
  - Focus management
  - Screen reader friendly
  - Form validation with custom messages
  - Proper autocomplete attributes

### Technical Details
- Built with TypeScript 5.3.3
- React 18.2.0 peer dependency
- Integrates with @org/auth-client hooks
- Bundled with tsup for CJS and ESM outputs
- Zero runtime dependencies (excluding peer deps)
- Full type safety with TypeScript

### Component Features

#### LoginForm
- Email/password authentication
- Remember me checkbox (configurable)
- Forgot password link (configurable)
- Sign up link (configurable)
- Loading state handling
- Server error display
- Client-side validation
- Success callback

#### RegisterForm
- Email, password, confirmation fields
- Optional name fields (configurable requirement)
- Password strength requirements
- Password matching validation
- Sign in link (configurable)
- Loading and error states
- Success callback

#### ForgotPasswordForm
- Simple email input
- Email format validation
- Success state with message
- Back to login navigation
- Loading and error states

#### ProfileForm
- Personal info: firstName, lastName, displayName
- Contact info: email (read-only), phone, mobile
- Professional info: title, jobTitle, department
- Preferences: language, timezone
- Section toggles (showExtendedFields)
- Phone number validation
- Dirty state tracking
- Only sends changed fields

#### UserMenu
- User avatar with image or initials
- Smart display name fallback
- Profile and settings navigation
- Logout with optional confirmation
- Configurable options visibility
- Click-outside and Escape key handling
- Fully accessible dropdown

### Translation Keys
- `common`: Shared strings (40+ keys)
- `login`: Login form strings (8 keys)
- `register`: Register form strings (9 keys)
- `forgotPassword`: Forgot password strings (6 keys)
- `resetPassword`: Reset password strings (6 keys)
- `changePassword`: Change password strings (6 keys)
- `profile`: Profile form strings (14 keys)
- `userMenu`: User menu strings (4 keys)
- `validation`: Validation messages (6 keys)
- `errors`: API error codes (14 keys)

### CSS Classes
- Form containers: `.auth-{component}-form`
- Form elements: `.auth-form`, `.auth-form-field`, `.auth-form-input`
- States: `.auth-form-input-error`, `.auth-form-error`
- Actions: `.auth-form-submit`, `.auth-form-link`
- Layout: `.auth-form-row`, `.auth-form-section`
- UserMenu: `.auth-user-menu-*` (15+ classes)

### Dependencies
```json
{
  "@org/auth-types": "workspace:*",
  "@org/auth-client": "workspace:*"
}
```

### Breaking Changes
None - initial release

### Migration Guide
First time installation - no migration needed.

## Future Roadmap

### v0.1.0 (Planned)
- Additional form components
  - `ResetPasswordForm`: Complete password reset with token
  - `ChangePasswordForm`: Standalone change password form
  - `EmailVerificationForm`: Email verification component
  - `TwoFactorForm`: 2FA authentication form
- Enhanced components
  - Password strength indicator
  - Avatar upload component
  - Social login buttons
  - Magic link login form
- Additional features
  - Form animations
  - Toast notifications integration
  - Dark mode support
  - More translation languages (French, German, Portuguese)
  - Custom validation rules support

### v0.2.0 (Planned)
- Advanced components
  - Organization switcher
  - Team member management
  - Permission management UI
  - Session management panel
  - Security settings panel
- Headless component variants
- Unstyled components for custom design systems
- Component composition utilities
- Form builder utilities
- Enhanced accessibility features

### v0.3.0 (Planned)
- Mobile-optimized components
- Native mobile component variants
- Biometric authentication UI (WebAuthn)
- QR code generation for 2FA
- Advanced customization hooks
- Theme system integration

## Notes

- This is an internal package for the Kameleon Platform
- All components use @org/auth-client hooks internally
- Components follow Kameleon Platform design patterns
- Fully typed with TypeScript for best developer experience
- Part of Phase 2 implementation (Client & UI)
- Ready for production use with proper styling

## Known Issues

None currently reported.

## Support

For issues, questions, or contributions, please contact the KameleonLabs development team.

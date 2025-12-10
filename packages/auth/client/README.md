# @org/auth-client

React client library for authentication in the Kameleon Platform. Provides React hooks, context providers, and a type-safe API client for authentication operations.

## Installation

```bash
pnpm add @org/auth-client
```

## Features

- **React Query Integration**: Built on top of `@tanstack/react-query` for efficient data fetching and caching
- **Type-Safe API Client**: Fully typed HTTP client for all auth endpoints
- **React Context & Hooks**: Easy-to-use hooks for authentication state management
- **Token Management**: Automatic token storage and refresh handling
- **SSR Compatible**: Works with server-side rendering
- **Customizable Storage**: Pluggable token storage (default: localStorage)

## Quick Start

### 1. Setup AuthProvider

Wrap your application with `AuthProvider`:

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

### 2. Use Authentication Hooks

```tsx
import { useAuth } from '@org/auth-client';

function LoginPage() {
  const { signIn, isLoading, error } = useAuth();

  const handleLogin = async (email: string, password: string) => {
    try {
      await signIn.mutateAsync({ email, password });
      // User is now authenticated
    } catch (err) {
      // Handle error
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {/* Your login form */}
    </form>
  );
}
```

## API Reference

### AuthProvider

Main provider component that manages authentication state.

**Props:**
- `children`: React nodes
- `apiConfig`: API client configuration
  - `baseUrl`: Base URL for auth API (default: '/api/auth')
  - `headers`: Custom headers
  - `interceptors`: Request/response interceptors
- `tokenStorage`: Custom token storage implementation (optional)
- `autoFetchUser`: Auto-fetch user on mount (default: true)

**Example:**
```tsx
<AuthProvider
  apiConfig={{
    baseUrl: 'https://api.example.com/auth',
    headers: { 'X-Custom-Header': 'value' }
  }}
  autoFetchUser={true}
>
  <App />
</AuthProvider>
```

### useAuth()

Main authentication hook providing auth state and actions.

**Returns:**
- `user`: Current user object (UserWithProfile | null)
- `isAuthenticated`: Boolean indicating auth status
- `isLoading`: Loading state
- `error`: Error object if any
- `signIn`: React Query mutation for sign in
- `signUp`: React Query mutation for sign up
- `signOut`: React Query mutation for sign out
- `forgotPassword`: React Query mutation for password reset request
- `resetPassword`: React Query mutation for password reset

**Example:**
```tsx
const {
  user,
  isAuthenticated,
  signIn,
  signUp,
  signOut
} = useAuth();

// Sign in
await signIn.mutateAsync({
  email: 'user@example.com',
  password: 'password123',
  rememberMe: true
});

// Sign up
await signUp.mutateAsync({
  email: 'user@example.com',
  password: 'password123',
  firstName: 'John',
  lastName: 'Doe'
});

// Sign out
await signOut.mutateAsync();

// Forgot password
await forgotPassword.mutateAsync({
  email: 'user@example.com'
});
```

### useUser()

Hook for user profile operations.

**Returns:**
- `user`: Current user with profile
- `isLoading`: Loading state
- `error`: Error object
- `updateProfile`: Mutation to update profile
- `changePassword`: Mutation to change password
- `updateAvatar`: Mutation to update avatar
- `refetch`: Function to refetch user data

**Example:**
```tsx
const { user, updateProfile, changePassword } = useUser();

// Update profile
await updateProfile.mutateAsync({
  firstName: 'Jane',
  lastName: 'Smith',
  phone: '+34123456789'
});

// Change password
await changePassword.mutateAsync({
  currentPassword: 'oldpass',
  newPassword: 'newpass123',
  confirmPassword: 'newpass123'
});
```

### useSession()

Hook for session and token management.

**Returns:**
- `accessToken`: Current access token
- `refreshToken`: Current refresh token
- `hasValidSession`: Boolean for valid session check
- `isAuthenticated`: Authentication status
- `refreshSession`: Mutation to refresh tokens
- `clearSession`: Function to clear session

**Example:**
```tsx
const {
  accessToken,
  hasValidSession,
  refreshSession,
  clearSession
} = useSession();

// Refresh session
if (!hasValidSession) {
  await refreshSession.mutateAsync();
}

// Clear session
clearSession();
```

### useSignIn(options)

Custom sign-in hook factory with options.

**Parameters:**
- `options`: Partial<UseMutationOptions> - React Query mutation options

**Example:**
```tsx
const signIn = useSignIn({
  onSuccess: (result) => {
    console.log('Signed in:', result.user);
    navigate('/dashboard');
  },
  onError: (error) => {
    console.error('Sign in failed:', error);
  }
});

await signIn.mutateAsync({ email, password });
```

### useSignUp(options)

Custom sign-up hook factory with options.

**Example:**
```tsx
const signUp = useSignUp({
  onSuccess: () => {
    showNotification('Account created successfully!');
    navigate('/onboarding');
  }
});
```

### useUpdateProfile(options)

Custom profile update hook factory with options.

**Example:**
```tsx
const updateProfile = useUpdateProfile({
  onSuccess: () => {
    showNotification('Profile updated!');
  }
});
```

### AuthApiClient

Low-level API client for authentication operations. Usually accessed through hooks, but can be used directly.

**Methods:**
- `signIn(data: SignInDto): Promise<AuthResult>`
- `signUp(data: SignUpDto): Promise<AuthResult>`
- `signOut(): Promise<void>`
- `getCurrentUser(): Promise<UserWithProfile>`
- `updateProfile(data: UpdateProfileDto): Promise<UserWithProfile>`
- `changePassword(data: ChangePasswordDto): Promise<{ message: string }>`
- `forgotPassword(data: ForgotPasswordDto): Promise<{ message: string }>`
- `resetPassword(data: ResetPasswordDto): Promise<{ message: string }>`
- `refreshAccessToken(): Promise<AuthResult>`

**Example:**
```tsx
import { getAuthApiClient } from '@org/auth-client';

const apiClient = getAuthApiClient({ baseUrl: '/api/auth' });
const result = await apiClient.signIn({ email, password });
```

## Advanced Usage

### Custom Token Storage

Implement custom token storage (e.g., for React Native):

```tsx
import { TokenStorage } from '@org/auth-client';

const customStorage: TokenStorage = {
  getAccessToken: () => AsyncStorage.getItem('accessToken'),
  getRefreshToken: () => AsyncStorage.getItem('refreshToken'),
  setTokens: (access, refresh) => {
    AsyncStorage.setItem('accessToken', access);
    if (refresh) AsyncStorage.setItem('refreshToken', refresh);
  },
  clearTokens: () => {
    AsyncStorage.removeItem('accessToken');
    AsyncStorage.removeItem('refreshToken');
  }
};

<AuthProvider tokenStorage={customStorage}>
  <App />
</AuthProvider>
```

### Protected Routes

Create protected route components:

```tsx
import { useAuth } from '@org/auth-client';
import { Navigate } from 'react-router-dom';

function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) return <LoadingSpinner />;
  if (!isAuthenticated) return <Navigate to="/login" />;

  return children;
}
```

### Role-Based Access Control

```tsx
import { useHasRole } from '@org/auth-client';

function AdminPanel() {
  const isAdmin = useHasRole('admin');

  if (!isAdmin) {
    return <p>Access denied</p>;
  }

  return <div>Admin content</div>;
}
```

### Email Verification Check

```tsx
import { useIsVerified } from '@org/auth-client';

function Dashboard() {
  const isVerified = useIsVerified();

  if (!isVerified) {
    return <EmailVerificationBanner />;
  }

  return <DashboardContent />;
}
```

## Type Safety

All DTOs and entities are fully typed using types from `@org/auth-types`:

```tsx
import type {
  SignInDto,
  SignUpDto,
  UpdateProfileDto,
  UserWithProfile,
  AuthResult
} from '@org/auth-types';
```

## Error Handling

Errors from the API are typed and include error codes:

```tsx
const { signIn } = useAuth();

try {
  await signIn.mutateAsync({ email, password });
} catch (error: any) {
  const errorCode = error?.response?.data?.error?.code;

  switch (errorCode) {
    case 'INVALID_CREDENTIALS':
      setError('Invalid email or password');
      break;
    case 'EMAIL_NOT_VERIFIED':
      setError('Please verify your email first');
      break;
    default:
      setError('An error occurred');
  }
}
```

## Best Practices

1. **Use hooks instead of direct API client**: Hooks provide better integration with React and automatic state management.

2. **Handle loading states**: Always check `isLoading` to provide feedback to users.

3. **Handle errors gracefully**: Use error codes to provide specific error messages.

4. **Implement auto-logout on token expiration**: The library handles this automatically, but you can customize the behavior.

5. **Use QueryClient for advanced caching**: Configure React Query's QueryClient for optimal caching strategy.

## Dependencies

- `react` ^18.0.0
- `react-dom` ^18.0.0
- `@tanstack/react-query` ^5.17.0
- `@org/auth-types` workspace:*
- `@org/api-client` workspace:*

## License

Proprietary - KameleonLabs Platform

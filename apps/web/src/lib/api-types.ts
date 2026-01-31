/**
 * API Type Imports
 *
 * Re-export AppRouter type from API package for tRPC client.
 * This file serves as a type-only import bridge.
 */

// Import the AppRouter type from the API package using workspace path
// This enables full type inference for tRPC client calls
export type { AppRouter } from '../../../api/src/router';

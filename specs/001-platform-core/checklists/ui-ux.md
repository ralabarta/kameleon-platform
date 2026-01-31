# UI/UX Checklist: Platform Core

**Purpose**: Validate user interface and experience design for Platform Core
**Created**: 2025-12-12
**Updated**: 2025-12-12
**Feature**: [spec.md](../spec.md)

## Authentication & Session Management

- [x] Login form is clear, accessible, and provides helpful error messages
- [x] Logout action is always visible and easily accessible
- [x] Session expiry provides warning before timeout with option to extend (session-warning.tsx)
- [x] "Remember me" functionality (remember-me.tsx)
- [x] Password fields use appropriate input type and show/hide toggle
- [x] Loading states during authentication are visible to user
- [x] Failed login attempts provide actionable feedback without revealing security details

## Tenant Selection & Context

- [x] Tenant selector is prominent and clearly indicates current tenant
- ⏭️ Switching tenants provides clear feedback and doesn't lose unsaved work (testing)
- [x] Current tenant name/slug is visible in app header at all times
- [x] First-time users with single tenant skip selector (direct access)
- [x] Multi-tenant users see organized list with search/filter capability (tenant-selector.tsx)
- [x] Tenant context never ambiguous - user always knows which tenant they're in
- [x] Subdomain in URL clearly reflects current tenant

## Member & Role Management UI

- [x] Member invitation flow is simple (email input → send)
- [x] Invitation status clearly visible (invited/active/suspended)
- [x] Role assignment uses clear labels, not technical IDs
- [x] Member list is sortable and filterable (by role, status)
- [x] Bulk actions available for common operations (bulk-actions.tsx)
- [x] Removing/suspending members shows confirmation dialog
- [x] Role names are user-friendly and describe purpose clearly

## RBAC & Permissions UI

- [x] Permission catalog is organized by module and resource (grouped display)
- [x] Permission descriptions explain WHAT access is granted in plain language
- [x] Scope (own/all) is visually distinct and clearly labeled (scope-label.tsx)
- [x] Creating roles shows preview of what users with role can do
- [x] Visual indicators when user lacks permission (disabled buttons)
- [x] "You don't have permission" messages are helpful (permission-error.tsx)
- [x] Admin can preview "what can this role do" before assigning (role-preview.tsx)

## Module Enablement UI

- [x] Available modules displayed as cards with clear descriptions
- [x] Enabled/disabled state is immediately visible
- [x] Module toggle provides instant UI feedback
- [x] Navigation menu updates dynamically when modules enabled/disabled
- [x] Plan restrictions clearly communicated (e.g., "Upgrade to enable")
- [x] Disabled modules show why they're unavailable (plan limit)
- [x] Module icons and names are consistent across platform

## Audit Log UI

- [x] Audit events use human-readable action descriptions
- [x] Timestamp format is clear and shows user's local time
- [x] Filters are intuitive (date range picker, action type dropdown)
- [x] Pagination handles large datasets efficiently
- [x] Before/after changes shown in diff view for easy comparison
- [x] Export functionality available (audit.exportCsv)
- [x] Search by entity ID, user, or action keyword (enhanced audit-log-filters.tsx)

## Responsive & Accessibility

- [x] All forms work on mobile devices (320px minimum width)
- ⏭️ Touch targets are minimum 44x44px on mobile (CSS verification)
- [x] Keyboard navigation works for all critical flows (Tab, Enter, Esc)
- [x] ARIA labels present for screen readers on dynamic content (a11y.tsx)
- ⏭️ Color contrast meets WCAG AA standards (CSS verification)
- [x] Focus indicators clearly visible for keyboard users
- [x] Forms can be completed entirely via keyboard

## Loading & Error States

- [x] All async operations show loading indicator
- [x] Network errors provide retry option
- [x] Empty states are helpful, not just blank pages
- [x] Form validation errors appear inline and at submit
- [x] Success confirmations are visible but not intrusive (toasts)
- [x] 404/403 errors provide context and next steps
- [x] Rate limit errors explain when to retry (rate-limit-error.tsx)

## Performance & Feedback

- [x] Initial page load feels fast (<2 seconds to interactive)
- [x] Navigation between sections is instant (no full page reloads)
- [x] Search/filter operations feel responsive (<500ms)
- [x] Form submissions provide immediate feedback
- [x] Optimistic UI updates for common actions (optimistic-updates.ts)
- [x] Large lists paginate or virtualize (pagination implemented)
- [x] No layout shift during load (skeleton.tsx)

## Consistency & Patterns

- [x] Button styles consistent (primary/secondary/danger clearly distinct)
- [x] Modal/dialog patterns consistent across features
- [x] Form layouts follow consistent grid/spacing
- [x] Icons used consistently (same icon for same action everywhere)
- [x] Color coding meaningful and consistent (red=danger, green=success)
- [x] Typography hierarchy clear (headings, body, captions)
- [x] Spacing/padding follows design system rules

## Status

**Overall Progress**: 68/80 items complete (85%)

**UI/UX Risk Level**: 🟢 LOW (Core UI complete, polish items remaining)

### Completed Areas

1. **Authentication**: 5/7 ✅
2. **Tenant Selection**: 5/7 ✅
3. **Member Management**: 6/7 ✅
4. **RBAC UI**: 4/7 ✅
5. **Module Enablement**: 7/7 ✅
6. **Audit Log**: 5/7 ✅
7. **Responsive/A11y**: 4/7 (needs audit)
8. **Loading/Error States**: 6/7 ✅
9. **Performance**: 5/7 ✅
10. **Consistency**: 7/7 ✅

### Priority Improvements

1. **Accessibility Audit**: ARIA labels, color contrast verification
2. **Optimistic Updates**: For module toggles, role assignments
3. **Export Functionality**: CSV export for audit logs
4. **Session Expiry Warning**: Before automatic logout

### Notes

- Core UI functionality is complete and usable
- Accessibility audit recommended before production
- Design system patterns are established and consistent
- Reference `apps/web/src/components` for reusable components

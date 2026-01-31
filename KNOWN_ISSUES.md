# Known Issues - Alpha Release v0.1.0

## TypeScript Configuration Errors

### Non-Critical (Does not affect runtime functionality)

The following TypeScript compilation errors exist but do **NOT** affect application functionality. These are configuration issues that will be addressed in future releases.

#### 1. @kameleon/platform-tenancy

**Error:** `TS6059: File 'tests/resolver.test.ts' is not under 'rootDir'`

**Cause:** Test files are located in `tests/` directory but `tsconfig.json` specifies `rootDir: "src"`

**Impact:** None - tests run correctly, only affects type-check command

**Status:** Will be fixed in v0.2.0

---

#### 2. @kameleon/platform-authz

**Errors:**

- `TS6059: File 'tests/permission-check.test.ts' is not under 'rootDir'`
- `TS6059: File 'tests/scope-evaluation.test.ts' is not under 'rootDir'`

**Cause:** Test files are located in `tests/` directory but `tsconfig.json` specifies `rootDir: "src"`

**Impact:** None - tests run correctly, only affects type-check command

**Status:** Will be fixed in v0.2.0

---

#### 3. @kameleon/platform-audit

**Errors:**

- `TS6059: File '@kameleon/platform-types/src/index.ts' is not under 'rootDir'`
- Multiple cross-package import warnings
- `TS6133: 'prisma' is declared but its value is never read` (2 instances in `writer.ts`)

**Cause:** Cross-package TypeScript references configuration needs optimization

**Impact:** None - imports work correctly at runtime

**Status:** Will be refactored in v0.2.0

---

## Workaround

To run type checking and see only critical errors:

```bash
# Skip these packages during type-check
pnpm run type-check --filter='!@kameleon/platform-tenancy' --filter='!@kameleon/platform-authz' --filter='!@kameleon/platform-audit'
```

---

## Build Status

✅ **Production builds succeed** despite these warnings  
✅ **All tests pass**  
✅ **Runtime functionality unaffected**

---

## Future Improvements

- [ ] Refactor `tsconfig.json` in affected packages to include `tests/` directory
- [ ] Optimize cross-package TypeScript references
- [ ] Remove unused variable declarations in audit package

# SmartHire AI – Frontend

React 19 + TypeScript + Vite + Tailwind CSS v4 frontend application with a standardized **Vitest + React Testing Library** unit testing setup.

## Unit Testing Setup

- **Runner & Environment:** [vitest.config.ts](./vitest.config.ts) (`jsdom`, V8 coverage)
- **Global Test Setup:** [tests/setup.ts](./tests/setup.ts) (`@testing-library/jest-dom/vitest`, automatic `cleanup()`, `matchMedia`/`ResizeObserver`/`scrollIntoView` mocks)
- **Shared Test Utilities:** [tests/test-utils.tsx](./tests/test-utils.tsx) (`renderWithProviders` wrapping Redux `<Provider>` and `<MemoryRouter>`, plus re-exported `@testing-library/react` and `userEvent`)
- **TypeScript Checking:** [tsconfig.test.json](./tsconfig.test.json)

### Available Scripts

```bash
npm run dev            # Start Vite development server
npm run typecheck      # Typecheck app, node config, and test files
npm run lint           # Run ESLint
npm test               # Run all unit tests once
npm run test:watch     # Run Vitest in watch mode
npm run test:coverage  # Run tests with V8 coverage report
npm run build          # Production typecheck and Vite build
```

### Writing New Component Tests

1. Add test files under `tests/unit/` mirroring `src/` (for example, `tests/unit/components/ui/MyComponent.test.tsx`).
2. Import `render`, `renderWithProviders`, `screen`, and `userEvent` from `tests/test-utils`.
3. Test accessible roles, labels, user interactions, loading/error states, and callbacks rather than internal implementation details.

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

### Authentication checks

- `npm test` runs Vitest, including real Axios requests to a temporary loopback HTTP server.
- `npm run test:integration` runs only the loopback tests. The server controls response timing and status codes.
- `npm run test:e2e` runs Playwright against the local Vite app and Identity Service. Use a disposable database with migrations applied and a dedicated provisioned admin. Supply the matching `E2E_ADMIN_EMAIL` and `E2E_ADMIN_PASSWORD` through the test runner environment. Never use VITE-prefixed credentials. Set `VITE_API_BASE_URL` to the local Identity API and allow the frontend origin http://localhost:5173 in Identity Service.
- Install Chromium with `npx playwright install chromium` or set `PLAYWRIGHT_CHANNEL=chrome` to use installed Chrome.

The browser test checks login, refresh cookie scope, rotation, parallel unauthorized requests, sign-out and protected navigation. It deliberately invalidates two outgoing bearer headers and leaves all backend responses intact. Run against development Vite because the parallel request check loads the application's Axios client through Vite.

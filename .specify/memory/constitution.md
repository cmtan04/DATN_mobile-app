# StayHub Mobile App (mobile-app) Constitution

## Core Principles

### I. Feature-Modular Mobile Architecture

All mobile source code MUST follow the module structure under `src/app`, `src/modules/{auth,booking,location,map,payment,support,user}`, and `src/shared` (`pages/screens -> hooks/stores/services -> shared`). Bottom tab navigation MUST preserve the 4 primary customer tabs (*Khám phá*, *Bản đồ*, *Yêu thích*, *Cá nhân*) backed by native stack screens for details, booking, payment, QR tickets, and account workflows.

### II. Client-Only Auth Scope & Secure Token Storage

Mobile App MUST authenticate strictly under the `aud = "client"` scope and MUST block `Admin` accounts. Access and refresh tokens MUST be stored exclusively in `expo-secure-store` via `src/shared/services/secureStore.ts` and NEVER in plaintext storage. Token refresh and logout cleanup MUST be centralized in `src/shared/api/axiosClient.ts` and `src/shared/stores/authStore.ts`.

### III. Offline-Resilient QR Ticket & Real-Time Sync

Booking payment flows MUST provide VietQR checkout with a 10-minute hold-slot countdown and real-time updates via `react-native-sse`. Confirmed bookings MUST cache signed QR ticket payloads locally so customers can render high-contrast QR codes offline at check-in. Push notifications MUST register FCM device tokens via `expo-notifications` and route notification taps via deep links to the corresponding booking or screen.

### IV. Mobile UX, Native Permissions & Type Safety

Screens MUST prioritize ergonomic one-handed mobile interaction and degrade gracefully when location, camera/gallery, or notification permissions are denied. Server state MUST use TanStack Query v5 while client/session state uses Zustand v5. TypeScript checking (`npm run typecheck`, `tsc --noEmit`) MUST pass with zero errors.

### V. Pragmatic Verification & Simplicity

Features MUST follow YAGNI, prefer native Expo/React Native primitives over heavy third-party wrappers, and reuse `src/shared` components and types. Every behavioral change MUST pass `npm run typecheck` and targeted runtime or unit verification before completion.

## Technical Constraints & Architecture

- **Core Stack**: Expo ~57, React Native 0.86, React 19, TypeScript 6, React Navigation 7 (Native Stack + Bottom Tabs), `@tanstack/react-query` 5, Zustand 5, Axios.
- **Native & Real-Time Capabilities**: `expo-secure-store`, `expo-location`, `expo-notifications`, `expo-image-picker`, `expo-clipboard`, `expo-device`, `react-native-sse`, `react-native-qrcode-svg`, `react-native-svg`, `react-native-webview`.
- **Quality Gate**: `npm run typecheck` (`tsc --noEmit`).

## Development Workflow & Quality Gates

- Feature work MUST follow `.agents/rules/speckit_flow_routing.md`, placing Spec Kit artifacts in `specs/<###-feature-name>/` and gap/architecture notes in `docs/`.
- Direct commits to `main`, `master`, `dev`, or `develop` and unapproved `git push` commands are prohibited; changes MUST live on dedicated feature branches.
- Protected configuration files (`package.json`, `app.json`, `tsconfig.json`, `.env*`, `.gitignore`) MUST NOT be modified without explicit approval.

## Governance

This constitution supersedes ad-hoc practices in `mobile-app`. Amendments require updating `.specify/memory/constitution.md` with semantic versioning (`MAJOR` for breaking governance changes, `MINOR` for new principles/sections, `PATCH` for clarifications) and confirming active Spec Kit specs/plans comply.

**Version**: 1.0.0 | **Ratified**: 2026-12-16 | **Last Amended**: 2026-12-16

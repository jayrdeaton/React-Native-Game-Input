# TODO

## Take the tilt code from `@tastic/core` (Jay, 2026-12-30: yes)

From the 2026-12-30 audit of the `@rific` and `@tastic` packages. Tilt is split over two packages, with the same axis table in both: `tiltToScreenAxes` there, `remapTiltToScreenAxes` in `src/orientation.ts` here.

- **Land the uncommitted Mac keyboard work here first.**
- **Move `@tastic/core/interface-orientation`** (`edgeDip`, `tiltToScreenAxes`, `trackInterfaceOrientation`) into an entry of its own, `./interface-orientation`, with its tests. Not into `./tilt`, which stays free of `expo-screen-orientation`; that becomes an optional peer, for the new entry only.
- **Keep one axis table.** The two name the landscapes differently, so check each caller when they become one.
- **Users to move:** PuckTastic (`src/shared/paddleGame/utils/tiltInput.ts` and `components/TiltInputLayer.tsx`), Swirlio (`src/hooks/useTiltGravityCenter.ts`), TiltTastic (`src/shared/tilt/useTiltInput.ts`).
- **Telling a Mac:** `useIsTouchPrimaryDevice` is moving to `@rific/core`, which can't read this package's native module by name. This package tells it instead (`@rific/core`'s TODO.md).
- **README and npm description:** "for local-multiplayer arcade games" becomes "for React Native games": one-player games use it too.

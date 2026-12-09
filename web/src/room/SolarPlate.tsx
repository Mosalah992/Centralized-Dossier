// Ancarion's plate is the public door to the Solar; no word is required.

import { forwardRef, useImperativeHandle, type RefObject } from 'react';

import type { Navigate } from '../router';
import { DOOR_SWING_OPEN_MS, type AncarionHandle } from './RoomPortrait';

export interface PlateHandle {
  knock(): void;
  approach(): void;
}

export const SolarPlate = forwardRef<PlateHandle, { ancarion: RefObject<AncarionHandle>; navigate: Navigate }>(
  function SolarPlate({ ancarion, navigate }, ref) {
    useImperativeHandle(ref, () => ({
      approach() { ancarion.current?.warm(); },
      knock() {
        if (ancarion.current?.reducedMotion() ?? true) {
          navigate('/solar');
          return;
        }
        ancarion.current?.openDoor();
        window.setTimeout(() => navigate('/solar'), DOOR_SWING_OPEN_MS * 0.7);
      },
    }), [ancarion, navigate]);

    return null;
  },
);

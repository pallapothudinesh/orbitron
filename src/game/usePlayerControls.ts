import { useCallback, useEffect, useRef } from 'react';

export interface ControlInputs {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  shoot: boolean;
  boost: boolean;
}

export function usePlayerControls(active: boolean, onPauseToggle: () => void) {
  const inputsRef = useRef<ControlInputs>({
    forward: false,
    backward: false,
    left: false,
    right: false,
    shoot: false,
    boost: false,
  });

  const activeRef = useRef(active);
  activeRef.current = active;

  const onPauseRef = useRef(onPauseToggle);
  onPauseRef.current = onPauseToggle;

  const keyShootRef = useRef(false);
  const mouseShootRef = useRef(false);

  const resetInputs = useCallback(() => {
    keyShootRef.current = false;
    mouseShootRef.current = false;
    const inp = inputsRef.current;
    inp.forward = false;
    inp.backward = false;
    inp.left = false;
    inp.right = false;
    inp.shoot = false;
    inp.boost = false;
  }, []);

  // Reset held inputs whenever gameplay becomes inactive without re-registering listeners
  useEffect(() => {
    if (!active) {
      resetInputs();
    }
  }, [active, resetInputs]);

  // Single-registration keyboard, mouse, blur, and visibility listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (!e.repeat) {
          e.preventDefault();
          onPauseRef.current();
        }
        return;
      }
      if (!activeRef.current) return;

      const inp = inputsRef.current;
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          e.preventDefault();
          inp.forward = true;
          break;
        case 'KeyS':
        case 'ArrowDown':
          e.preventDefault();
          inp.backward = true;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          e.preventDefault();
          inp.left = true;
          break;
        case 'KeyD':
        case 'ArrowRight':
          e.preventDefault();
          inp.right = true;
          break;
        case 'Space':
          e.preventDefault();
          keyShootRef.current = true;
          inp.shoot = true;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          e.preventDefault();
          inp.boost = true;
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const inp = inputsRef.current;
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          inp.forward = false;
          break;
        case 'KeyS':
        case 'ArrowDown':
          inp.backward = false;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          inp.left = false;
          break;
        case 'KeyD':
        case 'ArrowRight':
          inp.right = false;
          break;
        case 'Space':
          keyShootRef.current = false;
          inp.shoot = mouseShootRef.current;
          break;
        case 'ShiftLeft':
        case 'ShiftRight':
          inp.boost = false;
          break;
      }
    };

    const handleMouseDown = (e: MouseEvent) => {
      if (!activeRef.current) return;
      if (e.button === 0 && (e.target as HTMLElement)?.tagName === 'CANVAS') {
        mouseShootRef.current = true;
        inputsRef.current.shoot = true;
      }
    };

    const handleMouseUp = (e: MouseEvent) => {
      if (e.button === 0) {
        mouseShootRef.current = false;
        inputsRef.current.shoot = keyShootRef.current;
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        resetInputs();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('blur', resetInputs);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      window.removeEventListener('blur', resetInputs);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      resetInputs();
    };
  }, [resetInputs]);

  return inputsRef;
}

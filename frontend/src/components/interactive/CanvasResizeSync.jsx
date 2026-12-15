import { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';

/**
 * Synchronously syncs WebGL renderer size and renders a frame right after R3F bounds change,
 * preventing blank/cleared canvas frames when resizing on mobile or desktop.
 */
export function CanvasResizeSync() {
  const { gl, scene, camera, size, invalidate } = useThree();

  useLayoutEffect(() => {
    if (size.width > 0 && size.height > 0) {
      gl.setSize(size.width, size.height, false);
      gl.render(scene, camera);
      invalidate();
    }
  }, [gl, scene, camera, invalidate, size.width, size.height]);

  return null;
}

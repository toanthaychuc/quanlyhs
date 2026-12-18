import { useLayoutEffect } from 'react';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';

/**
 * Synchronously syncs WebGL renderer size and optional background color right after bounds or theme change,
 * preventing blank or stale-background canvas frames when resizing or toggling Dark Mode.
 */
export function CanvasResizeSync({ backgroundColor }) {
  const { gl, scene, camera, size, invalidate } = useThree();

  useLayoutEffect(() => {
    if (backgroundColor) {
      scene.background = new THREE.Color(backgroundColor);
      gl.setClearColor(backgroundColor, 1);
    }
    if (size.width > 0 && size.height > 0) {
      gl.setSize(size.width, size.height, false);
      gl.render(scene, camera);
      invalidate();
    }
  }, [gl, scene, camera, invalidate, size.width, size.height, backgroundColor]);

  return null;
}

import {useEffect, useState} from 'react';
import type {ViewportMetrics} from '../types';

function readMetrics(): ViewportMetrics {
  if (typeof window === 'undefined') {
    return {
      width: 1440,
      height: 900,
      orientation: 'landscape',
      isMobile: false,
      isTablet: false,
      isDesktop: true,
    };
  }
  const width = window.innerWidth;
  const height = window.innerHeight;
  const orientation = width >= height ? 'landscape' : 'portrait';
  const isMobile = width < 768;
  const isTablet = width >= 768 && width < 1120;
  const isDesktop = width >= 1120;
  return {width, height, orientation, isMobile, isTablet, isDesktop};
}

export function useViewportOrientation(): ViewportMetrics {
  const [metrics, setMetrics] = useState<ViewportMetrics>(readMetrics);

  useEffect(() => {
    const update = () => setMetrics(readMetrics());
    window.addEventListener('resize', update, {passive: true});
    window.addEventListener('orientationchange', update, {passive: true});
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return metrics;
}

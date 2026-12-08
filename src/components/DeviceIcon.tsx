import { Camera, Monitor, Network, Printer, Router } from 'lucide-react';
import type { DeviceCategory } from '../types';

export function DeviceCategoryIcon({
  category,
  className = 'w-4 h-4',
}: {
  category: DeviceCategory;
  className?: string;
}) {
  switch (category) {
    case 'pc':
      return <Monitor className={className} />;
    case 'printer':
      return <Printer className={className} />;
    case 'cctv':
      return <Camera className={className} />;
    case 'router':
      return <Router className={className} />;
    case 'switch':
      return <Network className={className} />;
  }
}

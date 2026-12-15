import {
  Anchor,
  Compass,
  Crown,
  Flame,
  Leaf,
  Shield,
  Star,
  Sun,
} from 'lucide-react';
import type { AvatarId } from '../types/game';

interface AvatarIconProps {
  avatar: AvatarId;
  className?: string;
  size?: number;
}

export function AvatarIcon({ avatar, className = '', size = 16 }: AvatarIconProps) {
  const props = { size, className, strokeWidth: 2.2 };
  switch (avatar) {
    case 'crown':
      return <Crown {...props} />;
    case 'anchor':
      return <Anchor {...props} />;
    case 'sun':
      return <Sun {...props} />;
    case 'leaf':
      return <Leaf {...props} />;
    case 'star':
      return <Star {...props} />;
    case 'flame':
      return <Flame {...props} />;
    case 'shield':
      return <Shield {...props} />;
    case 'compass':
    default:
      return <Compass {...props} />;
  }
}

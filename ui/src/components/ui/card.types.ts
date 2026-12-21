import type { ComponentProps } from 'react';

export interface CardProps extends ComponentProps<'div'> {
  active?: boolean;
}

export interface ImageCardProps extends ComponentProps<'div'> {
  src: string;
  alt: string;
  aspectRatio?: 'video' | 'square' | 'portrait';
  active?: boolean;
}

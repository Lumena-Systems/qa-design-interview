import * as React from 'react';

import { cn } from '../../utils';
import type { CardProps, ImageCardProps } from './card.types';

function Card({ className, active, ...props }: CardProps) {
  return (
    <div
      data-slot="card"
      className={cn(
        'bg-card text-card-foreground flex flex-col gap-4 rounded-lg border py-6 shadow-xs transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]',
        active &&
          'border-transparent ring-2 ring-offset-3 ring-offset-background ring-purple-500/30 dark:ring-purple-500 shadow-[0_10px_40px_-10px_rgba(239,239,249,0.9)] dark:shadow-[0_10px_40px_-10px_rgba(147,51,234,0.6)]',
        className,
      )}
      {...props}
    />
  );
}

function CardHeader({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-header"
      className={cn(
        '@container/card-header grid auto-rows-min grid-rows-[auto_auto] items-start gap-2 px-6 has-data-[slot=card-action]:grid-cols-[1fr_auto] [.border-b]:pb-6',
        className,
      )}
      {...props}
    />
  );
}

function CardTitle({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-title"
      className={cn('leading-none font-medium', className)}
      {...props}
    />
  );
}

function CardDescription({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-description"
      className={cn('text-muted-foreground text-sm font-light', className)}
      {...props}
    />
  );
}

function CardAction({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-action"
      className={cn(
        'col-start-2 row-span-2 row-start-1 self-start justify-self-end',
        className,
      )}
      {...props}
    />
  );
}

function CardContent({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-content"
      className={cn('px-6', className)}
      {...props}
    />
  );
}

function CardFooter({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="card-footer"
      className={cn('flex items-center px-6 [.border-t]:pt-6', className)}
      {...props}
    />
  );
}

function ImageCard({
  className,
  src,
  alt,
  aspectRatio = 'video',
  active,
  children,
  ...props
}: ImageCardProps) {
  const aspectClass = {
    video: 'aspect-video',
    square: 'aspect-square',
    portrait: 'aspect-[3/4]',
  }[aspectRatio];

  return (
    <div
      data-slot="image-card"
      className={cn(
        'bg-transparent flex flex-col overflow-hidden rounded-lg transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]',
        active &&
          'border-transparent ring-2 ring-purple-500/30 dark:ring-purple-500 shadow-[0_10px_40px_-10px_rgba(239,239,249,0.9)] dark:shadow-[0_10px_40px_-10px_rgba(147,51,234,0.6)]',
        className,
      )}
      {...props}
    >
      <img
        src={src}
        alt={alt}
        className={cn('w-full object-cover', aspectClass)}
      />
      {children && (
        <div className="flex flex-col gap-6 p-4 bg-transparent">{children}</div>
      )}
    </div>
  );
}

export {
  Card,
  CardHeader,
  CardFooter,
  CardTitle,
  CardAction,
  CardDescription,
  CardContent,
  ImageCard,
};

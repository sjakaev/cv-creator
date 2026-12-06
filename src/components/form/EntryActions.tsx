'use client';

import { useRef } from 'react';
import { ArrowDown, ArrowUp, Trash } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EntryActionsProps {
  /** Shown as the card title and used in the buttons' accessible names. */
  name: string;
  isFirst: boolean;
  isLast: boolean;
  onMove: (step: -1 | 1) => void;
  onRemove: () => void;
}

/** Header of a list entry: its name, move up / down and remove buttons. */
export function EntryActions({ name, isFirst, isLast, onMove, onRemove }: EntryActionsProps) {
  const up = useRef<HTMLButtonElement>(null);
  const down = useRef<HTMLButtonElement>(null);

  const move = (step: -1 | 1) => {
    onMove(step);
    // Moving the card in the DOM drops focus: follow the entry, so it can be moved again right away.
    requestAnimationFrame(() => {
      const [pressed, other] = step === -1 ? [up.current, down.current] : [down.current, up.current];
      (pressed?.disabled ? other : pressed)?.focus();
    });
  };

  return (
    <div className="flex items-center justify-between gap-2 mb-4">
      <p className="font-medium truncate" aria-hidden="true">{name}</p>
      <div className="flex shrink-0 gap-1">
        <Button ref={up} variant="ghost" size="icon" onClick={() => move(-1)} disabled={isFirst} aria-label={`Move ${name} up`}>
          <ArrowUp className="h-4 w-4" />
        </Button>
        <Button ref={down} variant="ghost" size="icon" onClick={() => move(1)} disabled={isLast} aria-label={`Move ${name} down`}>
          <ArrowDown className="h-4 w-4" />
        </Button>
        <Button variant="destructive" size="icon" onClick={onRemove} aria-label={`Remove ${name}`}>
          <Trash className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

import type { HTMLAttributes, ReactNode } from 'react';
import type { InferredVisitType } from '../extract/inferVisitType';
import type { PlanAction } from '../planner/planner';
import type { VisitType } from '../rules/vocabulary';

export type CardVisitTone = InferredVisitType | VisitType;

export function planActionTone(action: PlanAction): CardVisitTone {
  if (action === 'anc' || action === 'referral_followup' || action === 'red_alert') return 'anc';
  if (action === 'newborn') return 'newborn';
  if (action === 'postnatal') return 'postnatal';
  if (action === 'child' || action === 'vaccine') return 'child';
  return 'unknown';
}

export function planActionLabel(action: PlanAction): string {
  if (action === 'referral_followup' || action === 'red_alert') return 'Follow-up';
  if (action === 'vaccine') return 'Vaccine';
  return VISIT_TYPE_TAG[planActionTone(action)];
}

export const VISIT_CARD_BG: Record<CardVisitTone, string> = {
  anc: 'bg-pink text-ink',
  newborn: 'bg-sky text-ink',
  postnatal: 'bg-lavender text-ink',
  child: 'bg-sand text-ink',
  unknown: 'bg-surface-variant text-ink',
  other: 'bg-surface-variant text-ink',
};

export const VISIT_TYPE_TAG: Record<CardVisitTone, string> = {
  anc: 'Pregnancy',
  newborn: 'Newborn',
  postnatal: 'After delivery',
  child: 'Child',
  unknown: 'General visit',
  other: 'General visit',
};

type CardProps = HTMLAttributes<HTMLDivElement> & {
  variant?: 'plain' | 'visit' | 'lavender' | 'warn' | 'success';
  visitType?: CardVisitTone;
  interactive?: boolean;
  children: ReactNode;
};

export function Card({
  variant = 'plain',
  visitType = 'unknown',
  interactive = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  const fill =
    variant === 'visit'
      ? VISIT_CARD_BG[visitType]
      : variant === 'lavender'
        ? 'bg-lavender text-ink'
        : variant === 'warn'
          ? 'bg-warn-fill text-ink'
          : variant === 'success'
            ? 'bg-sky text-ink'
            : 'bg-field text-ink border border-ink/10';

  return (
    <div
      className={[
        'rounded-lg p-5',
        fill,
        interactive
          ? 'cursor-pointer transition-transform duration-100 ease-[cubic-bezier(0.2,0,0,1)] active:scale-[0.98]'
          : '',
        className,
      ].join(' ')}
      {...rest}
    >
      {children}
    </div>
  );
}


import React from 'react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface FeatureCardProps {
  title: string;
  icon: React.ReactNode;
  isActive?: boolean;
  onClick?: () => void;
  className?: string;
}

const FeatureCard: React.FC<FeatureCardProps> = ({
  title,
  icon,
  isActive = false,
  onClick,
  className,
}) => {
  return (
    <Card
      className={cn(
        'flex flex-col items-center justify-center p-6 transition-all cursor-pointer hover:border-blindmate-blue',
        isActive ? 'border-4 border-blindmate-blue bg-blindmate-lightBlue/20' : 'border border-gray-200',
        'focus:outline-none focus:ring-4 focus:ring-blindmate-blue',
        className
      )}
      onClick={onClick}
      tabIndex={0}
      role="button"
      aria-pressed={isActive}
    >
      <div className={cn(
        'text-4xl mb-3',
        isActive ? 'text-blindmate-blue' : 'text-blindmate-darkGray'
      )}>
        {icon}
      </div>
      <h3 className={cn(
        'text-xl font-semibold text-center',
        isActive ? 'text-blindmate-blue' : 'text-blindmate-darkGray'
      )}>
        {title}
      </h3>
    </Card>
  );
};

export default FeatureCard;

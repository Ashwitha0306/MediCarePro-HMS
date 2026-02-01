import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp, TrendingDown } from 'lucide-react';

const StatCard = ({ 
  title, 
  value, 
  icon: Icon, 
  trend, 
  color = 'blue', 
  description, 
  loading = false 
}) => {
  // Safe defaults and optional chaining
  const safeTrend = trend || {};
  const isPositive = safeTrend.value >= 0;
  const trendValue = Math.abs(safeTrend.value || 0);
  const trendLabel = safeTrend.label || '';
  
  // Default color classes to avoid dynamic class issues
  const colorClasses = {
    blue: {
      bg: 'bg-blue-100 dark:bg-blue-900',
      text: 'text-blue-600 dark:text-blue-400'
    },
    green: {
      bg: 'bg-green-100 dark:bg-green-900',
      text: 'text-green-600 dark:text-green-400'
    },
    red: {
      bg: 'bg-red-100 dark:bg-red-900',
      text: 'text-red-600 dark:text-red-400'
    },
    yellow: {
      bg: 'bg-yellow-100 dark:bg-yellow-900',
      text: 'text-yellow-600 dark:text-yellow-400'
    },
    purple: {
      bg: 'bg-purple-100 dark:bg-purple-900',
      text: 'text-purple-600 dark:text-purple-400'
    }
  };

  const selectedColor = colorClasses[color] || colorClasses.blue;

  return (
    <Card className="bg-gradient-to-br from-white to-gray-50 dark:from-gray-900 dark:to-gray-800 border-0 shadow-sm">
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex-1">
            <div className="text-sm font-medium text-muted-foreground mb-1">
              {title || 'Statistic'}
            </div>
            <div className="text-2xl font-bold text-foreground mb-2">
              {loading ? (
                <div className="h-8 w-20 bg-accent rounded animate-pulse"></div>
              ) : (
                value ?? '0'
              )}
            </div>
            {safeTrend.value !== undefined && (
              <div className={`flex items-center text-xs ${
                isPositive ? 'text-green-600' : 'text-red-600'
              }`}>
                {isPositive ? (
                  <TrendingUp className="h-3 w-3 mr-1" />
                ) : (
                  <TrendingDown className="h-3 w-3 mr-1" />
                )}
                {trendValue}% {trendLabel}
              </div>
            )}
            {description && (
              <div className="text-xs text-muted-foreground mt-1">
                {description}
              </div>
            )}
          </div>
          {Icon && (
            <div className={`p-3 rounded-full ${selectedColor.bg}`}>
              <Icon className={`h-6 w-6 ${selectedColor.text}`} />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default StatCard;
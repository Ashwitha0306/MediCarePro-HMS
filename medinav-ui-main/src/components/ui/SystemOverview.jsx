import React from 'react';
import { Users, Activity, TrendingUp, Calendar } from 'lucide-react';

const SystemOverview = ({ data, loading }) => {
  if (loading) {
    return (
      <div className="bg-card rounded-lg border p-4">
        <h3 className="text-lg font-semibold mb-4">System Overview</h3>
        {Array(4).fill(0).map((_, i) => (
          <div key={i} className="flex items-center justify-between mb-4 animate-pulse">
            <div>
              <div className="h-4 bg-muted rounded w-20 mb-2"></div>
              <div className="h-3 bg-muted rounded w-16"></div>
            </div>
            <div className="h-8 bg-muted rounded w-12"></div>
          </div>
        ))}
      </div>
    );
  }

  const overviewItems = [
    {
      label: 'Total Users',
      value: data?.totalUsers || 0,
      icon: Users,
      color: 'text-primary',
      description: 'All system users'
    },
    {
      label: 'Active Users',
      value: data?.activeUsers || 0,
      icon: Activity,
      color: 'text-success',
      description: 'Currently active'
    },
    {
      label: 'Recent Registrations',
      value: data?.recentRegistrations || 0,
      icon: TrendingUp,
      color: 'text-warning',
      description: 'Last 7 days'
    },
    {
      label: 'Department Stats',
      value: data?.departmentStats?.length || 0,
      icon: Calendar,
      color: 'text-secondary',
      description: 'Active departments'
    }
  ];

  return (
    <div className="bg-card rounded-lg border p-4">
      <h3 className="text-lg font-semibold mb-4">System Overview</h3>
      <div className="space-y-4">
        {overviewItems.map((item, index) => (
          <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/20">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-lg bg-background ${item.color}`}>
                <item.icon size={20} />
              </div>
              <div>
                <div className="font-semibold text-foreground">{item.value}</div>
                <div className="text-sm text-muted-foreground">{item.label}</div>
              </div>
            </div>
            <div className="text-xs text-muted-foreground text-right">
              {item.description}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SystemOverview;
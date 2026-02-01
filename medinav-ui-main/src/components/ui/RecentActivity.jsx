import React from 'react';
import { Activity, User, Clock } from 'lucide-react';

const RecentActivity = ({ activities, loading, title = "Recent Activity" }) => {
  if (loading) {
    return (
      <div className="bg-card rounded-lg border p-4">
        <h3 className="text-lg font-semibold mb-4">{title}</h3>
        {Array(5).fill(0).map((_, i) => (
          <div key={i} className="flex items-center space-x-3 mb-3 animate-pulse">
            <div className="w-8 h-8 bg-muted rounded-full"></div>
            <div className="flex-1">
              <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-muted rounded w-1/2"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="bg-card rounded-lg border p-4">
      <div className="flex items-center gap-2 mb-4">
        <Activity size={20} className="text-primary" />
        <h3 className="text-lg font-semibold">{title}</h3>
      </div>
      
      <div className="space-y-3 max-h-80 overflow-y-auto">
        {activities.length === 0 ? (
          <div className="text-center text-muted-foreground py-4">
            No recent activity
          </div>
        ) : (
          activities.map((activity, index) => (
            <div key={index} className="flex items-start space-x-3 p-2 rounded-lg hover:bg-muted/50 transition-colors">
              <div className="flex-shrink-0 w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                <User size={16} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {activity.user || 'System'} • <span className="text-muted-foreground capitalize">{activity.role}</span>
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  {activity.action === 'CREATE_USER' && 'Created new user account'}
                  {activity.action === 'UPDATE_USER' && 'Updated user information'}
                  {activity.action === 'DELETE_USER' && 'Deleted user account'}
                  {activity.action === 'TOGGLE_USER_STATUS' && 'Changed user status'}
                  {activity.action === 'VIEW_USERS' && 'Viewed user list'}
                  {!['CREATE_USER', 'UPDATE_USER', 'DELETE_USER', 'TOGGLE_USER_STATUS', 'VIEW_USERS'].includes(activity.action) && 
                    (activity.details || activity.action)}
                </p>
                <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                  <Clock size={12} />
                  {new Date(activity.timestamp).toLocaleTimeString()}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default RecentActivity;
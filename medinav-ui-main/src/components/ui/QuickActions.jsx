import React from 'react';
import { Link } from 'react-router-dom';

const QuickActions = ({ actions }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {actions.map((action, index) => (
        <Link
          key={index}
          to={action.action}
          className="block p-4 bg-card border rounded-lg hover:border-primary/50 hover:shadow-md transition-all duration-200 group"
        >
          <div className={`w-12 h-12 rounded-lg bg-${action.color}/10 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
            <action.icon 
              size={24} 
              className={`text-${action.color}`}
            />
          </div>
          <h3 className="font-semibold text-foreground mb-1 group-hover:text-primary transition-colors">
            {action.title}
          </h3>
          <p className="text-sm text-muted-foreground">
            {action.description}
          </p>
        </Link>
      ))}
    </div>
  );
};

export default QuickActions;
import React from 'react';

export const StatCard = ({ title, value, subText, icon: Icon, theme = 'navy' }) => {
  return (
    <div className="stat-card">
      <div className="stat-info">
        <p>{title}</p>
        <h3>{value}</h3>
        {subText && <div className="sub-desc">{subText}</div>}
      </div>
      {Icon && (
        <div className={`stat-icon ${theme}`}>
          <Icon size={24} />
        </div>
      )}
    </div>
  );
};

export default StatCard;

import React, { useEffect } from 'react';
import { processCloudSyncQueue } from '../lib/storage';

export const OfflineIndicator: React.FC = () => {
  useEffect(() => {
    // Process sync silently when coming back online
    const handleOnline = () => {
      processCloudSyncQueue();
    };

    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  // Return null to avoid fixed on-screen floating badges that clutter the view
  return null;
};

'use client';

import { useState } from 'react';
import { LinksList } from './LinksList';
import { ShortenerForm } from './ShortenerForm';

export function Workspace() {
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  return (
    <div className="space-y-8">
      <ShortenerForm onCreated={() => setRefreshTrigger((n) => n + 1)} />
      <LinksList refreshTrigger={refreshTrigger} />
    </div>
  );
}

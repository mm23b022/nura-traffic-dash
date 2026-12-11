import React, { useMemo } from 'react';
import { MockEnergyCoinSessionAdapter } from './services/energyCoinService';
import { NuraPlayZone } from './playzone/NuraPlayZone';

export const App: React.FC = () => {
  const coinService = useMemo(() => new MockEnergyCoinSessionAdapter(120), []);

  return (
    <main className="nura-shell">
      <div className="nura-phone-frame">
        <NuraPlayZone coinService={coinService} />
      </div>
    </main>
  );
};

export default App;

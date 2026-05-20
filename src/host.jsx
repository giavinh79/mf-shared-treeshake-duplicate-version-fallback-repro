import { Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

const HostNanoidCard = lazy(() => import('./HostNanoidCard.jsx'));

const RemoteActionPanel = () => {
  const [output, setOutput] = useState('Loading remote...');

  useEffect(() => {
    import('remoteMf/entry')
      .then(remote => {
        setOutput(JSON.stringify(remote.createRemoteAction(), null, 2));
      })
      .catch(error => {
        setOutput(String(error?.stack || error));
        throw error;
      });
  }, []);

  return <pre>{output}</pre>;
};

const App = () => (
  <main>
    <Suspense fallback={<p>Loading HostNanoidCard...</p>}>
      <HostNanoidCard />
    </Suspense>
    <RemoteActionPanel />
  </main>
);

createRoot(document.getElementById('root')).render(<App />);

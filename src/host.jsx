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
        const message = String(error?.stack || error);
        setOutput(message);
        throw error;
      });
  }, []);

  return <pre>{output}</pre>;
};

const App = () => (
  <main>
    <h1>Rspack MF nanoid repro</h1>
    <Suspense fallback={<p>Loading host nanoid...</p>}>
      <HostNanoidCard />
    </Suspense>
    <RemoteActionPanel />
  </main>
);

createRoot(document.getElementById('root')).render(<App />);

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, type AppProps } from './App';
import { applyMotion } from '@deal-city/table-ui/motion';
import '@deal-city/table-ui/motion/motion.css';
import './app.css';

// Before the first paint: the styles read the animation switch from <html data-motion>.
applyMotion();

async function options(): Promise<AppProps> {
  if (import.meta.env.MODE !== 'scenes') return {};
  const { isScene, scene } = await import('./scenes');
  const query = new URLSearchParams(location.search);
  const name = query.get('scene');
  const seed = query.get('seed');
  return {
    open: isScene(name) ? scene(name) : undefined,
    seed: seed === null ? undefined : Number(seed),
    pace: query.has('fast') ? 0.05 : 1,
  };
}

const root = createRoot(document.getElementById('root')!);
void options().then((props) =>
  root.render(
    <StrictMode>
      <App {...props} />
    </StrictMode>,
  ),
);

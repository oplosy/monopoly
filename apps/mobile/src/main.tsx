import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, type AppProps } from './App';
import './app.css';

async function options(): Promise<AppProps> {
  if (import.meta.env.MODE !== 'scenes') return {};
  const { isScene, scene } = await import('./scenes');
  const name = new URLSearchParams(location.search).get('scene');
  return isScene(name) ? { open: scene(name) } : {};
}

const root = createRoot(document.getElementById('root')!);
void options().then((props) =>
  root.render(
    <StrictMode>
      <App {...props} />
    </StrictMode>,
  ),
);

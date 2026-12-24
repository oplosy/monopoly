import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App, type AppProps } from './App';
import { applyMotion } from '@deal-city/table-ui/motion';
import '@deal-city/table-ui/motion/motion.css';
import './app.css';
import { Preferences } from '@capacitor/preferences';
import { connectBack } from './native';
import { createStore } from './store';
import { phoneLanguage, setLanguage } from './words';

// Before the first paint: the styles read the animation switch from <html data-motion>.
applyMotion();
setLanguage(phoneLanguage(navigator.language));
connectBack();
const store = createStore({
  get: async (key) => (await Preferences.get({ key })).value,
  set: (key, value) => Preferences.set({ key, value }),
  remove: (key) => Preferences.remove({ key }),
});

async function options(): Promise<AppProps> {
  if (import.meta.env.MODE !== 'scenes') return { store };
  const { isScene, scene } = await import('./scenes');
  const query = new URLSearchParams(location.search);
  const name = query.get('scene');
  const seed = query.get('seed');
  const language = phoneLanguage(query.get('lang') ?? navigator.language);
  setLanguage(language);
  return {
    store,
    language,
    open: isScene(name) ? scene(name) : undefined,
    seed: seed === null ? undefined : Number(seed),
    pace: query.has('fast') ? 0.05 : 1,
  };
}

const root = createRoot(document.getElementById('root')!);
void options().then(async (props) => {
  if (import.meta.env.MODE === 'scenes' && new URLSearchParams(location.search).has('cards')) {
    const { AllCards } = await import('./all-cards');
    return root.render(<AllCards />);
  }
  root.render(
    <StrictMode>
      <App {...props} />
    </StrictMode>,
  );
});

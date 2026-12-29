import '@fontsource/marcellus/latin-400.css';
import '@fontsource/pinyon-script/latin-400.css';
import '@fontsource/rouge-script/latin-400.css';
import './index.css';
import { createRoot } from 'react-dom/client';
import App from './App';
import { loadConfig } from './config';

const root = createRoot(document.getElementById('root')!);
loadConfig().then((c) => root.render(<App c={c} />)).catch((e) => {
  console.error(e);
  root.render(<p className="failed">The invitation could not be loaded. Please refresh the page.</p>);
});

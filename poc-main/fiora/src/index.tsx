import { createRoot } from 'react-dom/client';
import { I18nProvider } from 'react-aria-components';
import './app/globals.css';
import './components/fiora-chat/fioraTokens.css';
import { MIToastRegion } from './components/system/Toast/Toast';
import { FioraPrototype } from './components/fiora-chat/prototype/FioraPrototype';
const root = document.getElementById('root');
if (!root) throw new Error('Missing root');
createRoot(root).render(
  <I18nProvider locale="en-US"><FioraPrototype /><MIToastRegion /></I18nProvider>
);

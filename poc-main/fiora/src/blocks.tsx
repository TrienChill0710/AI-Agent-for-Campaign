import { createRoot } from 'react-dom/client';
import { I18nProvider } from 'react-aria-components';
import './app/globals.css';
import './components/fiora-chat/fioraTokens.css';
import { MIToastRegion } from './components/system/Toast/Toast';
import { FioraBlocks } from './components/fiora-chat/review/FioraBlocks';
const root = document.getElementById('root');
if (!root) throw new Error('Missing root');
createRoot(root).render(
  <I18nProvider locale="en-US"><FioraBlocks /><MIToastRegion /></I18nProvider>
);

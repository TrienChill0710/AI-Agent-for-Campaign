import { createRoot } from 'react-dom/client';
import { I18nProvider } from 'react-aria-components';
import './app/globals.css';
import './components/fiora-chat/fioraTokens.css';
import { MIToastRegion } from './components/system/Toast/Toast';
import { FioraChatView } from './components/fiora-chat/chat/FioraChatView';
const root = document.getElementById('root');
if (!root) throw new Error('Missing root');
createRoot(root).render(
  <I18nProvider locale="en-US"><FioraChatView /><MIToastRegion /></I18nProvider>
);

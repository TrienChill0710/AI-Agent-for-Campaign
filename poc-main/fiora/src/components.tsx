import { createRoot } from 'react-dom/client';
import { I18nProvider } from 'react-aria-components';
import './app/globals.css';
import './components/fiora-chat/fioraTokens.css';
import { MIToastRegion } from './components/system/Toast/Toast';
import { FioraGallery } from './components/fiora-chat/gallery/FioraGallery';
const root = document.getElementById('root');
if (!root) throw new Error('Missing root');
createRoot(root).render(
  <I18nProvider locale="en-US"><FioraGallery /><MIToastRegion /></I18nProvider>
);

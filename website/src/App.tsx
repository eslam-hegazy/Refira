import { LanguageProvider } from './app/providers/LanguageContext';
import { AppRouter } from './app/router/AppRouter';
import { TopProgressBar } from './components/ui/TopProgressBar';

export function App() {
  return (
    <LanguageProvider>
      <TopProgressBar />
      <AppRouter />
    </LanguageProvider>
  );
}

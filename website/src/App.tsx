import { LanguageProvider } from './app/providers/LanguageContext';
import { AppRouter } from './app/router/AppRouter';

export function App() {
  return (
    <LanguageProvider>
      <AppRouter />
    </LanguageProvider>
  );
}

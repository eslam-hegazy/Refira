import { LanguageProvider } from './app/providers/LanguageContext';
import { AuthProvider } from './app/providers/AuthContext';
import { AppRouter } from './app/router/AppRouter';
import { TopProgressBar } from './components/ui/TopProgressBar';

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <TopProgressBar />
        <AppRouter />
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;

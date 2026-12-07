import { LanguageProvider } from './app/providers/LanguageContext';
import { AuthProvider } from './app/providers/AuthContext';
import { AppRouter } from './app/router/AppRouter';

export function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <AppRouter />
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;

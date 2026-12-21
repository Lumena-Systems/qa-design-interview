import { Navigate, Route, Routes } from 'react-router-dom';

import { AppShell } from './pages/App';

export function App() {
  return (
    <Routes>
      <Route path="/app/*" element={<AppShell />} />
      <Route path="*" element={<Navigate to="/app/qa" replace />} />
    </Routes>
  );
}

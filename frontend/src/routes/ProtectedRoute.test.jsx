import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute.jsx';

let authState;
vi.mock('../hooks/AuthContext.jsx', () => ({
  useAuth: () => authState,
}));

function renderAt(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/login" element={<p>Login page</p>} />
        <Route element={<ProtectedRoute />}>
          <Route path="/leads" element={<p>Leads content</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute', () => {
  it('redirects anonymous visitors to the login page', () => {
    authState = { user: null, status: 'ready', isAdmin: false };
    renderAt('/leads');
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('renders protected content for signed-in users', () => {
    authState = { user: { id: '1', role: 'SALES_REP' }, status: 'ready', isAdmin: false };
    renderAt('/leads');
    expect(screen.getByText('Leads content')).toBeInTheDocument();
  });
});

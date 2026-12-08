import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from './LoginPage.jsx';

const login = vi.fn();
vi.mock('../../hooks/AuthContext.jsx', () => ({
  useAuth: () => ({ user: null, login }),
}));

describe('LoginPage', () => {
  it('validates required fields before calling the API', async () => {
    login.mockClear();
    render(<MemoryRouter><LoginPage /></MemoryRouter>);
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(login).not.toHaveBeenCalled();
  });

  it('rejects a malformed email address', async () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>);
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.type(screen.getByLabelText('Password'), 'secret');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(screen.getByText('Enter a valid email address')).toBeInTheDocument());
  });

  it('submits valid credentials', async () => {
    login.mockResolvedValueOnce({ id: '1', role: 'ADMIN' });
    render(<MemoryRouter><LoginPage /></MemoryRouter>);
    await userEvent.type(screen.getByLabelText('Email'), 'admin@clientflow.local');
    await userEvent.type(screen.getByLabelText('Password'), 'ClientFlowDev!2026');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() => expect(login).toHaveBeenCalledWith('admin@clientflow.local', 'ClientFlowDev!2026'));
  });
});

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button, EmptyState, StatusBadge, Modal } from './index.jsx';

describe('UI primitives', () => {
  it('shows status as text, not colour alone', () => {
    render(<StatusBadge value="NEGOTIATION" />);
    expect(screen.getByText('Negotiation')).toBeInTheDocument();
  });

  it('disables a button while loading', () => {
    render(<Button loading>Save</Button>);
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
  });

  it('renders an empty state with a description', () => {
    render(<EmptyState title="No leads yet" description="Add your first lead." />);
    expect(screen.getByText('No leads yet')).toBeInTheDocument();
    expect(screen.getByText('Add your first lead.')).toBeInTheDocument();
  });

  it('closes a dialog on Escape and labels it accessibly', async () => {
    const onClose = vi.fn();
    render(<Modal open onClose={onClose} title="Convert lead"><p>Body</p></Modal>);
    expect(screen.getByRole('dialog', { name: 'Convert lead' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });
});

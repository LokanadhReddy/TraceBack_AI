import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import { AuthPage } from '../pages/AuthPage';
import { ReportItemPage } from '../pages/ReportItemPage';

describe('AuthPage & ReportItemPage Flows', () => {
  it('switches between Sign In, Register, and Reset modes on AuthPage', () => {
    render(
      <AuthProvider>
        <MemoryRouter>
          <AuthPage />
        </MemoryRouter>
      </AuthProvider>,
    );

    expect(screen.getByRole('heading', { name: /Sign in to TraceBack AI/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Need an account\? Register/i }));
    expect(screen.getByRole('heading', { name: /Create your account/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Back to Sign In/i }));
    fireEvent.click(screen.getByRole('button', { name: /Forgot password\?/i }));
    expect(screen.getByRole('heading', { name: /Reset your password/i })).toBeInTheDocument();
  });

  it('renders accessible form controls on ReportItemPage and isolates private verification field to found items', () => {
    const { rerender } = render(
      <MemoryRouter>
        <ReportItemPage type="lost" />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText(/Item Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Category/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Upload item photo/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Private Verification Information/i)).not.toBeInTheDocument();

    rerender(
      <MemoryRouter>
        <ReportItemPage type="found" />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText(/Private Verification Information/i)).toBeInTheDocument();
  });
});

import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { LandingPage } from '../pages/LandingPage';

describe('LandingPage', () => {
  it('renders TraceBack AI headline and primary CTAs', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );
    expect(screen.getByText(/Lost Something\?/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Report Lost Item/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Report Found Item/i })).toBeInTheDocument();
  });
});

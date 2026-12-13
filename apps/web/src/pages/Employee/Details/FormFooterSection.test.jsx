import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import FormFooterSection from './FormFooterSection';

describe('FormFooterSection Component', () => {
  it('renders the mandatory fields text', () => {
    render(<FormFooterSection />);
    expect(screen.getByText('All fields are mandatory')).toBeInTheDocument();
  });

  it('renders both Cancel and Save buttons', () => {
    render(<FormFooterSection />);
    expect(screen.getByRole('button', { name: /Cancel/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Save/i })).toBeInTheDocument();
  });
});

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import EmploymentTypeSection from './EmploymentTypeSection';

describe('EmploymentTypeSection Component', () => {
  it('renders the title correctly', () => {
    render(<EmploymentTypeSection />);
    expect(screen.getByText('Employee information')).toBeInTheDocument();
  });

  it('renders all employment type toggle buttons', () => {
    render(<EmploymentTypeSection />);
    expect(screen.getByRole('button', { name: /Full Time/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Part Time/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Agent/i })).toBeInTheDocument();
  });

  it('allows selecting a different employment type', () => {
    render(<EmploymentTypeSection />);
    const partTimeButton = screen.getByRole('button', { name: /Part Time/i });
    
    // ToggleButton components from MUI use aria-pressed to denote selection
    fireEvent.click(partTimeButton);
    expect(partTimeButton).toHaveAttribute('aria-pressed', 'true');
  });
});

import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import WorkingLocationSection from './WorkingLocationSection';

describe('WorkingLocationSection Component', () => {
  it('renders the labeled value fields with correct text', () => {
    render(<WorkingLocationSection />);
    
    // Check for Labels
    expect(screen.getByText('Grade')).toBeInTheDocument();
    expect(screen.getByText('ESIC IP')).toBeInTheDocument();

    // Check for Values
    expect(screen.getByText('UAN 101066352070')).toBeInTheDocument();
    expect(screen.getByText('4939334013')).toBeInTheDocument();
  });
});

import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import PaginationControlsSection from './PaginationControlsSection';

describe('PaginationControlsSection Component', () => {
  it('renders pagination controls correctly', () => {
    render(<PaginationControlsSection />);
    
    // Check for page numbers
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
  });
});

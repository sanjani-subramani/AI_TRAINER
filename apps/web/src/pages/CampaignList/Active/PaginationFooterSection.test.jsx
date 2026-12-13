import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import PaginationFooterSection from './PaginationFooterSection';

describe('PaginationFooterSection Component', () => {
  it('renders pagination controls and icons', () => {
    render(<PaginationFooterSection />);
    
    // Check for control icons via their aria-labels
    expect(screen.getByLabelText('First page')).toBeInTheDocument();
    expect(screen.getByLabelText('Previous page')).toBeInTheDocument();
    expect(screen.getByLabelText('Next page')).toBeInTheDocument();
    expect(screen.getByLabelText('Last page')).toBeInTheDocument();
    
    // Check for page numbers and ellipsis
    expect(screen.getByLabelText('Page 1')).toBeInTheDocument();
    expect(screen.getByLabelText('Page 2')).toBeInTheDocument();
    expect(screen.getByText('...')).toBeInTheDocument();
  });
});


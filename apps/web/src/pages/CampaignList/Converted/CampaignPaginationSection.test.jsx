import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import { CampaignPaginationSection } from './CampaignPaginationSection';

describe('CampaignPaginationSection Component', () => {
  it('renders pagination controls correctly', () => {
    render(<CampaignPaginationSection />);
    
    // Check for page numbers
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('...')).toBeInTheDocument();
    
    // Check active aria-current state for static mocked page 1
    const page1Button = screen.getByText('1');
    expect(page1Button).toHaveAttribute('aria-current', 'page');
  });
});

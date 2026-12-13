import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import CampaignPaginationSection from './CampaignPaginationSection';

describe('CampaignPaginationSection Component', () => {
  it('renders pagination controls correctly', () => {
    render(<CampaignPaginationSection />);
    
    // Check for page numbers
    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
  });
});

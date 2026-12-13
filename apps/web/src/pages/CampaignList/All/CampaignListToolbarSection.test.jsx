import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import CampaignListToolbarSection from './CampaignListToolbarSection';

describe('CampaignListToolbarSection Component', () => {
  it('renders the header title and total count', () => {
    render(<CampaignListToolbarSection />);
    expect(screen.getByText('All campaign list')).toBeInTheDocument();
    expect(screen.getByText('Total count - 1000')).toBeInTheDocument();
  });

  it('renders the search input field and download button', () => {
    render(<CampaignListToolbarSection />);
    
    // Check for the search placeholder
    expect(screen.getByPlaceholderText('Search')).toBeInTheDocument();
    
    // Check for download button
    expect(screen.getByText('Download')).toBeInTheDocument();
  });
});

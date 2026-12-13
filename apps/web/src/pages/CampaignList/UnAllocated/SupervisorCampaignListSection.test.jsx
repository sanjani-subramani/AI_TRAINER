import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import SupervisorCampaignListSection from './SupervisorCampaignListSection';

describe('SupervisorCampaignListSection Component', () => {
  it('renders the header title and total count', () => {
    render(<SupervisorCampaignListSection />);
    expect(screen.getByText('All Un-allocated campaign list')).toBeInTheDocument();
    expect(screen.getByText('Total count - 6')).toBeInTheDocument();
  });

  it('renders the filter dropdowns and search input', () => {
    render(<SupervisorCampaignListSection />);
    expect(screen.getByPlaceholderText('Search')).toBeInTheDocument();
    
    // Check for dropdown labels (might appear multiple times due to table headers)
    expect(screen.getAllByText('Campaign name').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Campaign status').length).toBeGreaterThan(0);
  });

  it('renders the table with correct headers', () => {
    render(<SupervisorCampaignListSection />);
    
    // Check for some main table headers
    expect(screen.getByText('Generated Date')).toBeInTheDocument();
    expect(screen.getByText('Contact number')).toBeInTheDocument();
    expect(screen.getByText('Customer Name')).toBeInTheDocument();
    expect(screen.getAllByText('Campaign name').length).toBeGreaterThan(0);
  });

  it('renders table rows with static data correctly', () => {
    render(<SupervisorCampaignListSection />);
    
    // Check for a few data points from the static rows to ensure they render
    expect(screen.getAllByText('Arjun M').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Facebook').length).toBeGreaterThan(0);
    expect(screen.getAllByText('9876500001').length).toBeGreaterThan(0);
  });
});

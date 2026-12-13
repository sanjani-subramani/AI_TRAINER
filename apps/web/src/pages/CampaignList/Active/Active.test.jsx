import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ActiveView from './Active';

// Mock the CampaignStatusListPage wrapper component
jest.mock('../CampaignStatusListPage', () => ({
  CampaignStatusListPage: ({ title, campaignStatus }) => (
    <div data-testid="campaign-status-list">
      <h1>{title}</h1>
      <p>{campaignStatus}</p>
    </div>
  ),
}));

describe('ActiveView Component', () => {
  it('renders with correct title and status props', () => {
    render(<ActiveView />);
    
    expect(screen.getByTestId('campaign-status-list')).toBeInTheDocument();
    expect(screen.getByText('Active Leads list')).toBeInTheDocument();
    expect(screen.getByText('Active')).toBeInTheDocument();
  });
});

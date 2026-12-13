import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import UnAllocatedView from './UnAllocated';

// Mock the CampaignStatusListPage component
jest.mock('../CampaignStatusListPage', () => ({
  CampaignStatusListPage: ({ title, campaignStatus }) => (
    <div data-testid="campaign-status-list">
      <h1>{title}</h1>
      <p>{campaignStatus}</p>
    </div>
  ),
}));

describe('UnAllocatedView Component', () => {
  it('renders with correct title and status props', () => {
    render(<UnAllocatedView />);
    
    expect(screen.getByTestId('campaign-status-list')).toBeInTheDocument();
    expect(screen.getByText('Un-allocated Leads list')).toBeInTheDocument();
    expect(screen.getByText('Un-allocated')).toBeInTheDocument();
  });
});

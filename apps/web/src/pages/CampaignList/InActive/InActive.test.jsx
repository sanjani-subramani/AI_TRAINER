import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import InActiveView from './InActive';

// Mock the CampaignStatusListPage component
jest.mock('../CampaignStatusListPage', () => ({
  CampaignStatusListPage: ({ title, campaignStatus }) => (
    <div data-testid="campaign-status-list">
      <h1>{title}</h1>
      <p>{campaignStatus}</p>
    </div>
  ),
}));

describe('InActiveView Component', () => {
  it('renders with correct title and status props', () => {
    render(<InActiveView />);
    
    expect(screen.getByTestId('campaign-status-list')).toBeInTheDocument();
    expect(screen.getByText('Inactive Leads list')).toBeInTheDocument();
    expect(screen.getByText('Inactive')).toBeInTheDocument();
  });
});

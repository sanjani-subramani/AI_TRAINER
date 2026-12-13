import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import ConvertedView from './Converted';

// Mock the CampaignStatusListPage component
jest.mock('../CampaignStatusListPage', () => ({
  CampaignStatusListPage: ({ title, campaignStatus }) => (
    <div data-testid="campaign-status-list">
      <h1>{title}</h1>
      <p>{campaignStatus}</p>
    </div>
  ),
}));

describe('ConvertedView Component', () => {
  it('renders with correct title and status props', () => {
    render(<ConvertedView />);
    
    expect(screen.getByTestId('campaign-status-list')).toBeInTheDocument();
    expect(screen.getByText('Converted Leads list')).toBeInTheDocument();
    expect(screen.getByText('Converted')).toBeInTheDocument();
  });
});

import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import VoidView from './Void';

// Mock the CampaignStatusListPage component
jest.mock('../CampaignStatusListPage', () => ({
  CampaignStatusListPage: ({ title, campaignStatus }) => (
    <div data-testid="campaign-status-list">
      <h1>{title}</h1>
      <p>{campaignStatus}</p>
    </div>
  ),
}));

describe('VoidView Component', () => {
  it('renders with correct title and status props', () => {
    render(<VoidView />);
    
    expect(screen.getByTestId('campaign-status-list')).toBeInTheDocument();
    expect(screen.getByText('Void Leads list')).toBeInTheDocument();
    expect(screen.getByText('Void')).toBeInTheDocument();
  });
});

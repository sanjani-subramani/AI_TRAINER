import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import AllView from './All';

// Mock the CampaignStatusListPage component
jest.mock('../CampaignStatusListPage', () => ({
  CampaignStatusListPage: ({ title, hideEditAction }) => (
    <div data-testid="campaign-status-list">
      <h1>{title}</h1>
      <p data-testid="hide-edit">{hideEditAction ? 'true' : 'false'}</p>
    </div>
  ),
}));

describe('AllView Component', () => {
  it('renders with correct title and hides edit action', () => {
    render(<AllView />);
    
    expect(screen.getByTestId('campaign-status-list')).toBeInTheDocument();
    expect(screen.getByText('All Leads list')).toBeInTheDocument();
    expect(screen.getByTestId('hide-edit')).toHaveTextContent('true');
  });
});

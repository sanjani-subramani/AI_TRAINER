import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import CampaignFilterToolbarSection from './CampaignFilterToolbarSection';

describe('CampaignFilterToolbarSection Component', () => {
  it('renders the header title and total count', () => {
    render(<CampaignFilterToolbarSection />);
    expect(screen.getByText('Void campaign list')).toBeInTheDocument(); // Title currently implemented as Void campaign list
    expect(screen.getByText('Total count - 20')).toBeInTheDocument();
  });

  it('renders filter dropdowns and search input', () => {
    render(<CampaignFilterToolbarSection />);
    expect(screen.getByText('Campaign name')).toBeInTheDocument();
    expect(screen.getByText('Campaign status')).toBeInTheDocument();
    expect(screen.getByText('Product')).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Search')).toBeInTheDocument();
  });
});

import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import CampaignsTableSection from './CampaignsTableSection';

// Mock react-router-dom
jest.mock('react-router-dom', () => ({
  useNavigate: () => jest.fn(),
}));

// Mock campaign service to prevent import.meta syntax errors in Jest
jest.mock('../../../services/campaign/campaignService', () => ({
  campaignService: {
    updateCampaignStatus: jest.fn(),
  },
}));

describe('CampaignsTableSection Component', () => {
  it('renders the table with correct headers', () => {
    render(<CampaignsTableSection />);
    
    // Check for main table headers
    expect(screen.getByText('Generated Date')).toBeInTheDocument();
    expect(screen.getByText('Contact number')).toBeInTheDocument();
    expect(screen.getByText('Customer Name')).toBeInTheDocument();
    expect(screen.getByText('Campaign name')).toBeInTheDocument();
    expect(screen.getByText('Lead status')).toBeInTheDocument();
  });

  const sampleRows = [
    { id: 1, generatedDate: '16-10-2026', contactNumber: '8214710734', customerName: 'Aarav Kumar', campaignName: 'Whatsapp7', campaignStatus: 'Un-allocated' },
  ];

  it('shows selection checkboxes by default', () => {
    render(<CampaignsTableSection rows={sampleRows} />);

    expect(screen.getByLabelText('Select all rows')).toBeInTheDocument();
    expect(screen.getByLabelText('Select row 1')).toBeInTheDocument();
  });

  it('hides selection checkboxes when hideSelection is set', () => {
    render(<CampaignsTableSection rows={sampleRows} hideSelection />);

    expect(screen.queryByLabelText('Select all rows')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Select row 1')).not.toBeInTheDocument();
    expect(screen.getByText('Aarav Kumar')).toBeInTheDocument();
  });
});

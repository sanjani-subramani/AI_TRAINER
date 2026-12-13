import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { campaignService } from '../../services/campaign/campaignService';
import '@testing-library/jest-dom';
import { MemoryRouter } from 'react-router-dom';
import { CampaignStatusListPage } from './CampaignStatusListPage';

jest.mock('../../services/campaign/campaignService', () => ({
  campaignService: {
    getCampaignLeads: jest.fn(() => Promise.resolve({ rows: [], total: 0 })),
  },
}));

jest.mock('./Void/CampaignsTableSection', () => ({
  __esModule: true,
  default: ({ hideSelection }) => (
    <div data-testid="leads-table">{hideSelection ? 'selection hidden' : 'selection shown'}</div>
  ),
}));

jest.mock('./Void/CampaignToolbarSection', () => ({
  __esModule: true,
  LEAD_STATUS_FILTER_LABEL: 'Lead status',
  default: ({ title, hiddenFilters = [], leadStatusValue, onLeadStatusChange, onSearchChange }) => (
    <div>
      <h1>{title}</h1>
      <span data-testid="hidden-filters">{hiddenFilters.join('|')}</span>
      <span data-testid="lead-status-value">{leadStatusValue}</span>
      <button type="button" onClick={() => onLeadStatusChange('Active')}>pick active</button>
      <button type="button" onClick={() => onSearchChange('9004882049')}>apply search</button>
    </div>
  ),
}));

const renderWithState = (state, props = {}) =>
  render(
    <MemoryRouter initialEntries={[{ pathname: '/campaigns-list-active', state }]}>
      <CampaignStatusListPage title="Active Leads list" campaignStatus="Active" {...props} />
    </MemoryRouter>,
  );

describe('CampaignStatusListPage row selection', () => {
  it('shows selection when opened without the count-link flag', async () => {
    renderWithState({ campaignId: 1, leadStatus: 'Active' });

    expect(await screen.findByText('selection shown')).toBeInTheDocument();
  });

  it('hides selection when opened from a dashboard count link', async () => {
    renderWithState({ campaignId: 1, leadStatus: 'Active', hideSelection: true });

    expect(await screen.findByText('selection hidden')).toBeInTheDocument();
  });

  it('hides selection when the page sets hideSelection itself', async () => {
    renderWithState({ campaignId: 1 }, { hideSelection: true });

    expect(await screen.findByText('selection hidden')).toBeInTheDocument();
  });
});

describe('CampaignStatusListPage redundant filters', () => {
  it('hides campaign name and status filters for one campaign and one status', async () => {
    renderWithState({ campaignId: 61, campaignName: 'CRM6419', leadStatus: 'Active' });

    expect(await screen.findByText('CRM6419 - Active Leads list')).toBeInTheDocument();
    expect(screen.getByTestId('hidden-filters')).toHaveTextContent('Campaign name|Lead status');
  });

  it('keeps the status filter on the All leads list of a campaign', async () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/campaigns-list-all', state: { campaignId: 61, campaignName: 'CRM6419', leadStatus: 'All' } }]}>
        <CampaignStatusListPage title="All Leads list" />
      </MemoryRouter>,
    );

    expect(await screen.findByText('CRM6419 - All Leads list')).toBeInTheDocument();
    expect(screen.getByTestId('hidden-filters').textContent).toBe('Campaign name');
  });

  it('hides the assigned list filter when opened for one employee', async () => {
    renderWithState({ campaignId: 61, leadStatus: 'Active', employeeId: 7, employeeName: 'Ravi' });

    expect(await screen.findByTestId('hidden-filters')).toHaveTextContent('Assigned list');
  });

  it('shows every filter when opened without a campaign', async () => {
    render(
      <MemoryRouter initialEntries={['/campaigns-list-all']}>
        <CampaignStatusListPage title="All Leads list" />
      </MemoryRouter>,
    );

    expect((await screen.findByTestId('hidden-filters')).textContent).toBe('');
  });
});

describe('CampaignStatusListPage lead status filter', () => {
  it('reloads leads with the chosen status on the All leads list', async () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/campaigns-list-all', state: { campaignId: 61, campaignName: 'CRM6419', leadStatus: 'All' } }]}>
        <CampaignStatusListPage title="All Leads list" />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(campaignService.getCampaignLeads).toHaveBeenLastCalledWith(61, expect.objectContaining({ leadStatus: 'All' }));
    });

    fireEvent.click(screen.getByRole('button', { name: 'pick active' }));

    await waitFor(() => {
      expect(campaignService.getCampaignLeads).toHaveBeenLastCalledWith(61, expect.objectContaining({ leadStatus: 'Active', page: 0 }));
    });
    expect(screen.getByTestId('lead-status-value')).toHaveTextContent('Active');
  });
});

describe('CampaignStatusListPage search', () => {
  it('reloads leads from page 1 with the applied search', async () => {
    renderWithState({ campaignId: 61, leadStatus: 'Active' });

    await waitFor(() => expect(campaignService.getCampaignLeads).toHaveBeenCalled());
    fireEvent.click(screen.getByRole('button', { name: 'apply search' }));

    await waitFor(() => {
      expect(campaignService.getCampaignLeads).toHaveBeenLastCalledWith(
        61,
        expect.objectContaining({ search: '9004882049', page: 0 }),
      );
    });
  });
});

import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';
import '@testing-library/jest-dom';
import { CampaignToolbarSection } from './CampaignToolbarSection';

// Note: Ensure the component is exported in the file. If it's a default export, use `import CampaignToolbarSection from './CampaignToolbarSection';`
// Wait, looking at the code, it might be exported as default or named. I will use a default import if named fails, but I'll assume default import based on common patterns.
// Wait! Let me check how it is exported in `CampaignToolbarSection.jsx`.
// Let me use `require` so it handles both just in case, but let's try `import CampaignToolbarSection from './CampaignToolbarSection'` first.
import CampaignToolbarSectionDefault from './CampaignToolbarSection';

describe('CampaignToolbarSection Component', () => {
  it('renders the header title and total count', () => {
    // If it's default export, it will be `CampaignToolbarSectionDefault`. If it's named export, we might need to destructure it. 
    // Usually these are default exports in this project (except in a few places). Let's use it as default.
    const Component = CampaignToolbarSectionDefault || CampaignToolbarSection;
    
    render(<Component title="Void campaign list" totalCount={20} />);
    expect(screen.getByText('Void campaign list')).toBeInTheDocument();
    expect(screen.getByText('Total count - 20')).toBeInTheDocument();
  });

  it('renders the filter dropdowns and search input', () => {
    const Component = CampaignToolbarSectionDefault || CampaignToolbarSection;
    render(<Component />);
    expect(screen.getByPlaceholderText('Search')).toBeInTheDocument();
    expect(screen.getByText('Campaign name')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Lead status' })).toBeInTheDocument();
    expect(screen.queryByText('Campaign status')).not.toBeInTheDocument();
    expect(screen.getByText('Sub-Status')).toBeInTheDocument();
  });

  it('offers every lead status and reports the choice', () => {
    const onLeadStatusChange = jest.fn();
    render(<CampaignToolbarSection leadStatusValue="All" onLeadStatusChange={onLeadStatusChange} />);

    fireEvent.mouseDown(screen.getByRole('combobox', { name: 'Lead status' }));
    const listbox = screen.getByRole('listbox');
    const options = within(listbox).getAllByRole('option').map((option) => option.textContent);
    expect(options).toEqual(['Un-allocated', 'Active', 'Converted', 'Void', 'Inactive']);

    fireEvent.click(within(listbox).getByRole('option', { name: 'Active' }));
    expect(onLeadStatusChange).toHaveBeenCalledWith('Active');
  });

  it('keeps the label on the field and shows the selection as a removable chip', () => {
    const onLeadStatusChange = jest.fn();
    render(<CampaignToolbarSection leadStatusValue="Active" onLeadStatusChange={onLeadStatusChange} />);

    const field = screen.getByRole('combobox', { name: 'Lead status' });
    expect(field).toHaveValue('Active');
    expect(screen.queryByText('Lead status: Active', { selector: 'div[role="combobox"] *' })).not.toBeInTheDocument();

    const chip = screen.getByText('Lead status: Active').closest('.MuiChip-root');
    fireEvent.click(within(chip).getByTestId('CancelIcon'));
    expect(onLeadStatusChange).toHaveBeenCalledWith('All');
  });

  it('shows no chip when all statuses are selected', () => {
    render(<CampaignToolbarSection leadStatusValue="All" />);
    expect(screen.getByRole('combobox', { name: 'Lead status' })).toHaveValue('');
    expect(screen.queryByText(/^Lead status:/)).not.toBeInTheDocument();
  });

  it('hides filters listed in hiddenFilters', () => {
    render(<CampaignToolbarSection hiddenFilters={['Campaign name', 'Lead status']} />);
    expect(screen.queryByText('Campaign name')).not.toBeInTheDocument();
    expect(screen.queryByText('Lead status')).not.toBeInTheDocument();
    expect(screen.getByText('Sub-Status')).toBeInTheDocument();
  });

  it('applies search only on Enter or the search icon, then shows it as a removable chip', () => {
    const onSearchChange = jest.fn();
    const { rerender } = render(<CampaignToolbarSection searchValue="" onSearchChange={onSearchChange} />);
    const input = screen.getByPlaceholderText('Search');

    fireEvent.change(input, { target: { value: ' 90048 ' } });
    expect(onSearchChange).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSearchChange).toHaveBeenLastCalledWith('90048');

    fireEvent.change(input, { target: { value: '9004882049' } });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(onSearchChange).toHaveBeenLastCalledWith('9004882049');

    rerender(<CampaignToolbarSection searchValue="9004882049" onSearchChange={onSearchChange} />);
    const chip = screen.getByText('9004882049').closest('.MuiChip-root');
    fireEvent.click(within(chip).getByTestId('CancelIcon'));
    expect(onSearchChange).toHaveBeenLastCalledWith('');
  });

  it('shows no search chip before a search is applied', () => {
    render(<CampaignToolbarSection searchValue="" />);
    expect(document.querySelector('.MuiChip-root')).not.toBeInTheDocument();
  });
});

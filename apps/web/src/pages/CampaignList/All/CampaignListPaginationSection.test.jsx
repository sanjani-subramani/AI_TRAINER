import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { CampaignListPaginationSection } from './CampaignListPaginationSection';

describe('CampaignListPaginationSection Component', () => {
  it('renders pagination controls correctly for page 1', () => {
    render(
      <CampaignListPaginationSection 
        totalItems={50} 
        itemsPerPage={10} 
        currentPage={1} 
        onPageChange={() => {}} 
      />
    );
    
    // Previous/First should be disabled, Next/Last should be enabled
    expect(screen.getByLabelText('First page')).toBeDisabled();
    expect(screen.getByLabelText('Previous page')).toBeDisabled();
    expect(screen.getByLabelText('Next page')).not.toBeDisabled();
    expect(screen.getByLabelText('Last page')).not.toBeDisabled();
    
    // Page numbers
    expect(screen.getByLabelText('Page 1')).toHaveAttribute('aria-current', 'page');
    expect(screen.getByLabelText('Page 2')).toBeInTheDocument();
  });

  it('calls onPageChange when clicking a page', () => {
    const mockOnPageChange = jest.fn();
    render(
      <CampaignListPaginationSection 
        totalItems={50} 
        itemsPerPage={10} 
        currentPage={1} 
        onPageChange={mockOnPageChange} 
      />
    );
    
    const page2Button = screen.getByLabelText('Page 2');
    fireEvent.click(page2Button);
    
    expect(mockOnPageChange).toHaveBeenCalledWith(2);
  });
});

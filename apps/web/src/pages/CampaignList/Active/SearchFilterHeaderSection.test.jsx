import React from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import SearchFilterHeaderSection from './SearchFilterHeaderSection';

describe('SearchFilterHeaderSection Component', () => {
  it('renders the header title and total count', () => {
    render(<SearchFilterHeaderSection />);
    
    expect(screen.getByText('Active campaign list')).toBeInTheDocument();
    expect(screen.getByText('Total count - 20')).toBeInTheDocument();
  });

  it('renders filter Autocomplete fields and search input', () => {
    render(<SearchFilterHeaderSection />);
    
    // Check for placeholder text in Autocomplete and Search fields
    expect(screen.getByPlaceholderText('Campaign name')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Campaign status')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Sub-Status')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Search')).toBeInTheDocument();
  });
});

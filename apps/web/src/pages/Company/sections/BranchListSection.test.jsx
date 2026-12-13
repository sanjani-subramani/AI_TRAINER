import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import BranchListSection from './BranchListSection';

jest.mock('../../../services/branch/branchService', () => ({
  branchService: {
    getBranches: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
  },
}));

describe('BranchListSection', () => {
  const renderWithRouter = (ui) => {
    return render(<BrowserRouter>{ui}</BrowserRouter>);
  };

  it('renders the list section successfully', async () => {
    const { container } = renderWithRouter(<BranchListSection />);
    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });
  });
});

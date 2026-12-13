import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import BranchCreationSection from './BranchCreationSection';

jest.mock('../../../services/branch/branchService', () => ({
  branchService: {
    getBranchDetails: jest.fn().mockResolvedValue({}),
    getBranchById: jest.fn().mockResolvedValue({}),
    saveBranch: jest.fn().mockResolvedValue({ id: 1 }),
    uploadBranchFile: jest.fn().mockResolvedValue({ fileUrl: 'mockUrl' }),
  },
  BRANCH_FILE_TYPES: {
    seExp: 'SE_EXP',
    labourExp: 'LABOUR_EXP',
    rentalExp: 'RENTAL_EXP',
    othDoc: 'OTH_DOC',
  },
}));

jest.mock('../../../services/file/fileService', () => ({
  fileService: {
    getSignedUrl: jest.fn().mockResolvedValue('https://example.com/file'),
  },
}));

describe('BranchCreationSection', () => {
  const renderWithRouter = (ui) => {
    return render(<BrowserRouter>{ui}</BrowserRouter>);
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the form successfully', async () => {
    const { container } = renderWithRouter(<BranchCreationSection />);
    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });
  });

  it('validates all required fields upon saving when empty', async () => {
    const { branchService } = require('../../../services/branch/branchService');
    const { fireEvent } = require('@testing-library/react');

    renderWithRouter(<BranchCreationSection />);

    const saveButton = screen.getByRole('button', { name: /save/i });
    fireEvent.click(saveButton);

    await waitFor(() => {
      // Document upload required messages should be present
      const docRequiredErrors = screen.getAllByText('Document is required');
      expect(docRequiredErrors.length).toBe(3); // SE, Labour, Rental docs
    });

    // saveBranch should NOT be called
    expect(branchService.saveBranch).not.toHaveBeenCalled();
  });
});

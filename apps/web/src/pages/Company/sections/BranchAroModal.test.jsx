import React from 'react';
import { render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import BranchAroModal from './BranchAroModal';

jest.mock('../../../services/branch/branchService', () => ({
  branchService: {
    getUsersByRole: jest.fn().mockResolvedValue([]),
  }
}));

describe('BranchAroModal', () => {
  it('renders successfully', async () => {
    const { container } = render(<BranchAroModal open={true} onClose={() => {}} />);
    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });
  });
});

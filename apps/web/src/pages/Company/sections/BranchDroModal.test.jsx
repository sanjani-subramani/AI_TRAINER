import React from 'react';
import { render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import BranchDroModal from './BranchDroModal';

jest.mock('../../../services/branch/branchService', () => ({
  branchService: {
    getUsersByRole: jest.fn().mockResolvedValue([]),
  }
}));

describe('BranchDroModal', () => {
  it('renders successfully', async () => {
    const { container } = render(<BranchDroModal open={true} onClose={() => {}} />);
    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });
  });
});

import React from 'react';
import { render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import BranchHierarchyModal from './BranchHierarchyModal';

jest.mock('../../../services/branch/branchService', () => ({
  branchService: {
    getUsersByRole: jest.fn().mockResolvedValue([]),
  }
}));

describe('BranchHierarchyModal', () => {
  it('renders successfully', async () => {
    const { container } = render(<BranchHierarchyModal open={true} onClose={() => {}} hierarchy={[]} />);
    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });
  });
});

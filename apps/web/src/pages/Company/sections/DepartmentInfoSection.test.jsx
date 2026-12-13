import React from 'react';
import { render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import DepartmentInfoSection from './DepartmentInfoSection';

jest.mock('../../../services/department/departmentService', () => ({
  departmentService: {
    getDepartments: jest.fn().mockResolvedValue([]),
  }
}));

describe('DepartmentInfoSection', () => {
  const renderWithRouter = (ui) => {
    return render(<BrowserRouter>{ui}</BrowserRouter>);
  };

  it('renders successfully', async () => {
    const { container } = renderWithRouter(<DepartmentInfoSection />);
    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });
  });
});

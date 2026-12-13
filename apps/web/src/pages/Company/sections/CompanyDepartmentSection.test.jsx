import React from 'react';
import { render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import CompanyDepartmentSection from './CompanyDepartmentSection';

jest.mock('../../../services/department/departmentService', () => ({
  departmentService: {
    getDepartments: jest.fn().mockResolvedValue([]),
    createDepartment: jest.fn(),
    deleteDepartment: jest.fn(),
  },
}));

describe('CompanyDepartmentSection', () => {
  const renderWithRouter = (ui) => {
    return render(<BrowserRouter>{ui}</BrowserRouter>);
  };

  it('renders successfully', async () => {
    const { container } = renderWithRouter(<CompanyDepartmentSection />);
    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });
  });
});

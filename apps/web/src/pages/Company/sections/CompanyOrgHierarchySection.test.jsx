import React from 'react';
import { render, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import CompanyOrgHierarchySection from './CompanyOrgHierarchySection';

jest.mock('../../../services/employee/employeeService', () => ({
  employeeService: {
    getEmployees: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
  }
}));

jest.mock('../../../services/company/companyService', () => ({
  companyService: {
    getCompanyConfig: jest.fn().mockResolvedValue({}),
  }
}));

describe('CompanyOrgHierarchySection', () => {
  const renderWithRouter = (ui) => {
    return render(<BrowserRouter>{ui}</BrowserRouter>);
  };

  it('renders successfully', async () => {
    const { container } = renderWithRouter(<CompanyOrgHierarchySection />);
    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });
  });
});

import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import CompanyViewInfoSection from './CompanyViewInfoSection';
import { companyService } from '../../../services/company/companyService';
import { departmentService } from '../../../services/department/departmentService';
import { fileService } from '../../../services/file/fileService';

jest.mock('../../../services/company/companyService', () => ({
  companyService: {
    getCompanyConfig: jest.fn().mockResolvedValue({ companyName: 'Test Company' }),
  },
}));

jest.mock('../../../services/department/departmentService', () => ({
  departmentService: {
    getDepartments: jest.fn().mockResolvedValue([]),
  },
}));

jest.mock('../../../services/file/fileService', () => ({
  fileService: {
    getFileUrl: jest.fn(),
    getSignedUrl: jest.fn(),
  }
}));

jest.mock('../../../services/employee/employeeService', () => ({
  employeeService: {
    getEmployees: jest.fn().mockResolvedValue({ rows: [], total: 0 }),
  }
}));

describe('CompanyViewInfoSection', () => {
  const renderWithRouter = (ui) => {
    return render(<BrowserRouter>{ui}</BrowserRouter>);
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the view section', async () => {
    renderWithRouter(<CompanyViewInfoSection />);

    await waitFor(() => {
      expect(companyService.getCompanyConfig).toHaveBeenCalled();
    });
  });

  it('shows document thumbnails inline in the details grid and opens it in the preview dialog', async () => {
    companyService.getCompanyConfig.mockResolvedValueOnce({
      companyName: 'KCPL Company',
      panNumber: 'ABCDE1234F',
      panPath: 'pan/1/doc.webp',
      gstNumber: '765456789',
      gstPath: 'gst/1/doc.pdf',
      tanPath: 'null',
      othDocPath: 'othDoc/1/agreement.pdf',
      othDocPathName: 'agreement.pdf',
    });
    fileService.getSignedUrl.mockImplementation(async (path) => `https://signed.example/${path}`);

    renderWithRouter(<CompanyViewInfoSection />);

    const gstTile = await screen.findByRole('button', { name: 'Preview GST-765456789' });
    expect(screen.getByText('GST-765456789')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Preview PAN-ABCDE1234F' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Preview Other Docs-agreement.pdf' })).toBeInTheDocument();
    expect(screen.queryByText('View')).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByText('Documents')).not.toBeInTheDocument();
    // Not uploaded: placeholder tile with caption, but nothing to open.
    expect(screen.getByText('TAN certificate')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Preview TAN certificate/ })).not.toBeInTheDocument();
    expect(fileService.getSignedUrl).not.toHaveBeenCalledWith('null');

    fireEvent.click(gstTile);

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('GST-765456789');
    expect(dialog.querySelector('iframe')).toHaveAttribute('src', 'https://signed.example/gst/1/doc.pdf');
  });
});

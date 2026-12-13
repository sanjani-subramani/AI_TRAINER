import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import CompanyEditFormSection from './CompanyEditFormSection';
import { companyService } from '../../../services/company/companyService';
import { fileService } from '../../../services/file/fileService';

jest.mock('../../../services/company/companyService', () => ({
  companyService: {
    getCompanyConfig: jest.fn().mockResolvedValue({ companyName: 'Test Company' }),
    uploadCompanyFile: jest.fn(),
    saveCompanyConfig: jest.fn(),
  },
  COMPANY_FILE_TYPES: {},
}));

jest.mock('../../../services/file/fileService', () => ({
  fileService: {
    uploadFile: jest.fn(),
    getSignedUrl: jest.fn(),
  }
}));

describe('CompanyEditFormSection', () => {
  const renderWithRouter = (ui) => {
    return render(<BrowserRouter>{ui}</BrowserRouter>);
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the form and fetches initial data', async () => {
    renderWithRouter(<CompanyEditFormSection />);

    await waitFor(() => {
      expect(companyService.getCompanyConfig).toHaveBeenCalled();
    });

    expect(screen.getByLabelText(/Operation Name/i)).toBeInTheDocument();
  });

  it('loads previews for documents that were saved earlier', async () => {
    companyService.getCompanyConfig.mockResolvedValueOnce({
      companyName: 'KCPL Company',
      panNumber: 'ABCDE1234F',
      panPath: 'pan/1/doc.webp',
    });
    fileService.getSignedUrl.mockResolvedValue('https://signed.example/pan.webp');

    const { container } = renderWithRouter(<CompanyEditFormSection />);

    await waitFor(() => {
      expect(fileService.getSignedUrl).toHaveBeenCalledWith('pan/1/doc.webp');
    });
    await waitFor(() => {
      expect(container.querySelector('img[src="https://signed.example/pan.webp"]')).toBeInTheDocument();
    });
  });
});

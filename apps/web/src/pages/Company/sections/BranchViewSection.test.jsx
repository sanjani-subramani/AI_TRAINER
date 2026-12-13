import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import BranchViewSection from './BranchViewSection';
import { userStore } from '../../../stores/userStore';

jest.mock('../../../services/branch/branchService', () => ({
  branchService: {
    getBranchById: jest.fn().mockResolvedValue({
      id: 'branch-1',
      operationalName: 'Bangalore Main',
      phoneNumberOperational: '9876543210',
      phoneNumberCustomer: '9876543211',
      companyBranchCity: 'Bangalore',
      companyBranchAddress: 'MG Road, Bangalore',
      aroCity: 'Bangalore',
      aroBranchName: 'ARO Bangalore',
      aroAddress: 'Indiranagar',
      droCity: 'Bangalore',
      droBranchName: 'DRO Bangalore',
      droAddress: 'Koramangala',
      subZone: 'Central',
      zone: 'South',
      state: 'Karnataka',
      nation: 'India',
      seDocExpPath: 'docs/se_doc.jpg',
      seDocExpName: 'se_doc.jpg',
      laborDocExpPath: 'docs/labor.pdf',
      laborDocExpName: 'labor.pdf',
      rentalDocExpPath: '',
      rentalDocExpName: '',
      othDocPath: '',
      othDocName: '',
    }),
    getBranchDetails: jest.fn().mockResolvedValue({}),
  },
}));

jest.mock('../../../services/file/fileService', () => ({
  fileService: {
    getFileUrl: jest.fn(),
    getSignedUrl: jest.fn().mockImplementation((path) => Promise.resolve(`https://signed.example.com/${path}`)),
  },
}));

describe('BranchViewSection', () => {
  const renderWithRouter = (initialRoute = '/branch-view/branch-1') => {
    return render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <Routes>
          <Route path="/branch-view/:id" element={<BranchViewSection />} />
        </Routes>
      </MemoryRouter>
    );
  };

  beforeEach(() => {
    userStore.clear();
    userStore.setProfile({ role: 'ADMIN', userName: 'admin' });
    userStore.setPermissions(['*']);
  });

  afterEach(() => {
    userStore.clear();
  });

  it('renders the view section successfully', async () => {
    const { container } = renderWithRouter();
    await waitFor(() => {
      expect(container).toBeInTheDocument();
    });
  });

  it('renders Edit, Back, and Done buttons with appropriate states', async () => {
    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByText('Bangalore Main branch information')).toBeInTheDocument();
    });

    const editButton = screen.getByRole('button', { name: /^edit$/i });
    const backButton = screen.getByRole('button', { name: /^back$/i });
    const doneButton = screen.getByRole('button', { name: /^done$/i });

    expect(editButton).toBeInTheDocument();
    expect(editButton).not.toBeDisabled();

    expect(backButton).toBeInTheDocument();
    expect(backButton).not.toBeDisabled();

    expect(doneButton).toBeInTheDocument();
    expect(doneButton).not.toBeDisabled();
  });

  it('renders edit icon buttons for ARO, DRO, and Hierarchy', async () => {
    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByLabelText('Edit ARO')).toBeInTheDocument();
      expect(screen.getByLabelText('Edit DRO')).toBeInTheDocument();
      expect(screen.getByLabelText('Edit hierarchy')).toBeInTheDocument();
    });
  });

  it('renders document thumbnail avatars and opens the preview modal when clicked', async () => {
    const { fireEvent } = await import('@testing-library/react');
    renderWithRouter();

    await waitFor(() => {
      expect(screen.getAllByText('View').length).toBe(2);
    });

    // Both SE document and Labour document have View links
    const viewLinks = screen.getAllByText('View');
    expect(viewLinks).toHaveLength(2);

    // Click on the first View link (SE document) to open preview dialog
    fireEvent.click(viewLinks[0]);

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toBeInTheDocument();
    });
    expect(screen.getAllByText('SE document').length).toBeGreaterThanOrEqual(2);

    // Close preview
    const closeBtn = screen.getByLabelText('Close preview');
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('disables Edit button when branch-edit permission is missing', async () => {
    userStore.setProfile({ role: 'STAFF', userName: 'agent' });
    userStore.setPermissions([]);

    renderWithRouter();

    await waitFor(() => {
      expect(screen.getByText('Bangalore Main branch information')).toBeInTheDocument();
    });

    const editButton = screen.getByRole('button', { name: /^edit$/i });
    expect(editButton).toBeDisabled();
  });
});


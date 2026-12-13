import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import OrganizationHierarchy from './OrganizationHierarchy';

jest.mock('./sections/CompanyOrgHierarchySection', () => () => <div data-testid="org-hierarchy-section" />);

describe('OrganizationHierarchy Component', () => {
  it('should render the CompanyOrgHierarchySection component', () => {
    const { getByTestId } = render(
      <BrowserRouter>
        <OrganizationHierarchy />
      </BrowserRouter>
    );

    expect(getByTestId('org-hierarchy-section')).toBeInTheDocument();
  });
});

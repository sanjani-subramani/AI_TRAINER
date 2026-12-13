import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import CompanyView from './CompanyView';

jest.mock('./sections/CompanyViewInfoSection', () => () => <div data-testid="company-view-info-section" />);

describe('CompanyView Component', () => {
  it('should render the CompanyViewInfoSection component', () => {
    const { getByTestId } = render(
      <BrowserRouter>
        <CompanyView />
      </BrowserRouter>
    );

    expect(getByTestId('company-view-info-section')).toBeInTheDocument();
  });
});

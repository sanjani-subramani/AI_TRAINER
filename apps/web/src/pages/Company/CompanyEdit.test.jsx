import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import CompanyEdit from './CompanyEdit';

jest.mock('./sections/CompanyEditFormSection', () => () => <div data-testid="company-edit-form-section" />);

describe('CompanyEdit Component', () => {
  it('should render the CompanyEditFormSection component', () => {
    const { getByTestId } = render(
      <BrowserRouter>
        <CompanyEdit />
      </BrowserRouter>
    );

    expect(getByTestId('company-edit-form-section')).toBeInTheDocument();
  });
});

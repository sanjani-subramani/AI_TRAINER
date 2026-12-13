import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import Department from './Department';

jest.mock('./sections/DepartmentInfoSection', () => () => <div data-testid="department-info-section" />);

describe('Department Component', () => {
  it('should render the DepartmentInfoSection component', () => {
    const { getByTestId } = render(
      <BrowserRouter>
        <Department />
      </BrowserRouter>
    );

    expect(getByTestId('department-info-section')).toBeInTheDocument();
  });
});

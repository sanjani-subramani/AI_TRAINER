import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import BranchList from './BranchList';

jest.mock('./sections/BranchListSection', () => () => <div data-testid="branch-list-section" />);

describe('BranchList Component', () => {
  it('should render the BranchListSection component', () => {
    const { getByTestId } = render(
      <BrowserRouter>
        <BranchList />
      </BrowserRouter>
    );

    expect(getByTestId('branch-list-section')).toBeInTheDocument();
  });
});

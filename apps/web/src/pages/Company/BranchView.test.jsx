import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import BranchView from './BranchView';

jest.mock('./sections/BranchViewSection', () => () => <div data-testid="branch-view-section" />);

describe('BranchView Component', () => {
  it('should render the BranchViewSection component', () => {
    const { getByTestId } = render(
      <BrowserRouter>
        <BranchView />
      </BrowserRouter>
    );

    expect(getByTestId('branch-view-section')).toBeInTheDocument();
  });
});

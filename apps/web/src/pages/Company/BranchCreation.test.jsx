import React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import BranchCreation from './BranchCreation';

jest.mock('./sections/BranchCreationSection', () => () => <div data-testid="branch-creation-section" />);

describe('BranchCreation Component', () => {
  it('should render the BranchCreationSection component', () => {
    const { getByTestId } = render(
      <BrowserRouter>
        <BranchCreation />
      </BrowserRouter>
    );

    expect(getByTestId('branch-creation-section')).toBeInTheDocument();
  });
});
